require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ],
});

const commands = [
  new SlashCommandBuilder()
    .setName('broadcast')
    .setDescription('ناردنا پەیامەکێ بۆ چاتەکێ')
    .addChannelOption((o) =>
      o.setName('channel').setDescription('کەناڵ').setRequired(true)
    )
    .addStringOption((o) =>
      o.setName('message').setDescription('دەقێ پەیامێ').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  new SlashCommandBuilder()
    .setName('reaction-role')
    .setDescription('چێکرنا پەیاما وەرگرتنا ڕۆڵی ب ڕیاکشنێ')
    .addChannelOption((o) =>
      o.setName('channel').setDescription('کەناڵ').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('play')
    .setDescription('یارییا مژیلکرنێ (شێوازێ OwO)'),
].map((c) => c.toJSON());

client.once('clientReady', async () => {
  console.log(`Logged in as ${client.user.tag}`);

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  try {
    if (process.env.GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(client.user.id, process.env.GUILD_ID),
        { body: commands }
      );
      console.log('Guild commands synced!');
    } else {
      await rest.put(Routes.applicationCommands(client.user.id), {
        body: commands,
      });
      console.log('Global commands synced!');
    }
  } catch (err) {
    console.error('Command sync skipped:', err.code || err.message);
  }
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'broadcast') {
    const channel = interaction.options.getChannel('channel');
    const message = interaction.options.getString('message');
    await channel.send(message);
    await interaction.reply({ content: 'پەیام هاتە ناردن!', ephemeral: true });
  }

  if (interaction.commandName === 'play') {
    const coins = Math.floor(Math.random() * 500) + 50;
    await interaction.reply(`🎉 تە **${coins}** کۆین برنەوە!`);
  }

  if (interaction.commandName === 'reaction-role') {
    const channel = interaction.options.getChannel('channel');
    const msg = await channel.send('کلیک ل سەر ڕیاکشنا ✅ بکە بۆ وەرگرتنا ڕۆڵی!');
    await msg.react('✅');
    await interaction.reply({ content: 'پەیاما ڕیاکشنێ هاتە چێکرن!', ephemeral: true });
  }
});

client.login(process.env.DISCORD_TOKEN);
