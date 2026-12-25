import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionFlagsBits,
} from 'discord.js';
import { createGiveaway, getGiveaway, markGiveawayEnded } from '../database.js';
import { parseDuration } from '../utils/time.js';
import { sendLog } from '../utils/logging.js';

const POLL_EMOJIS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];

export async function finishGiveaway(client, giveaway) {
  const guild = await client.guilds.fetch(giveaway.guild_id).catch(() => null);
  if (!guild) return markGiveawayEnded(giveaway.message_id);
  const channel = await guild.channels.fetch(giveaway.channel_id).catch(() => null);
  const message = channel?.isTextBased() ? await channel.messages.fetch(giveaway.message_id).catch(() => null) : null;
  if (!message) {
    await markGiveawayEnded(giveaway.message_id);
    return;
  }
  const reaction = message.reactions.cache.get('🎉');
  const users = reaction ? await reaction.users.fetch() : null;
  const entrants = users ? [...users.values()].filter(user => !user.bot) : [];
  const shuffled = [...entrants];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  const winners = shuffled.slice(0, Number(giveaway.winner_count));
  const embed = EmbedBuilder.from(message.embeds[0] ?? new EmbedBuilder())
    .setColor(winners.length ? 0x2ECC71 : 0x95A5A6)
    .setTitle('Giveaway ended')
    .setDescription(`**Prize:** ${giveaway.prize}\n${winners.length ? `**Winner${winners.length > 1 ? 's' : ''}:** ${winners.map(user => `<@${user.id}>`).join(', ')}` : 'No valid entries were found.'}`)
    .setFooter({ text: `Entries: ${entrants.length}` });
  await message.edit({ embeds: [embed] });
  await message.reply({ content: winners.length ? `Congratulations ${winners.map(user => `<@${user.id}>`).join(', ')}! You won **${giveaway.prize}**.` : 'The giveaway ended with no valid entries.', allowedMentions: { users: winners.map(user => user.id) } });
  await markGiveawayEnded(giveaway.message_id);
  await sendLog(guild, 'Giveaway ended', `**Prize:** ${giveaway.prize}\n**Winners:** ${winners.map(user => user.tag).join(', ') || 'None'}`);
}

export async function runCommunity(interaction, context) {
  const name = interaction.commandName;
  if (!['serverinfo', 'userinfo', 'broadcast', 'poll', 'giveaway', 'ticketpanel', 'suggest', 'help', 'cv'].includes(name)) return false;

  if (name === 'help') {
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('KRD.DEV Bot — Command Guide')
      .setDescription('A modular community bot for your Discord server. Commands are available as slash commands.')
      .addFields(
        { name: 'Moderation', value: '`/ban` `/kick` `/timeout` `/untimeout` `/warn` `/warnings` `/purge` `/clear`' },
        { name: 'Server setup', value: '`/config` `/role` `/rolepanel` `/ticketpanel`' },
        { name: 'Community', value: '`/broadcast` `/poll` `/giveaway` `/suggest` `/serverinfo` `/userinfo` `/cv`' },
        { name: 'یاری و KRD Coins', value: '`/daily` `/work` `/balance` `/pay` `/profile` `/leaderboard` `/trivia` `/riddle` `/dice` `/guess` `/coinflip`\nکورتکراو: `/krd help` `/krd cv` `/krd trivia` `/krd riddle` `/krd dice` `/krd guess` `/krd cf` `/krd p`' },
        { name: 'Music', value: '`/play` `/pause` `/resume` `/skip` `/stop` `/queue` `/nowplaying` `/volume` `/leave` • `/krd p`' },
      )
      .setFooter({ text: 'KRD.DEV • Code • Create • Community' });
    return interaction.reply({ embeds: [embed] });
  }

  if (name === 'cv') {
    const fields = [['ناڤێ پێشاندانێ', interaction.options.getString('display_name')], ['کار / ئەرک', interaction.options.getString('work')], ['ئامێر', interaction.options.getString('device')], ['زمانێن قسەکرنێ', interaction.options.getString('spoken_languages')], ['زمانێن پرۆگرامسازیێ', interaction.options.getString('programming_languages')], ['وڵات', interaction.options.getString('country')], ['دەربارەی من', interaction.options.getString('bio')]].filter(([, value]) => value);
    if (!fields.length) return interaction.reply({ content: 'تکایە لانیکەم خانەیەک تژی بکە.', ephemeral: true });
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`CV • ${interaction.options.getString('display_name') || interaction.user.username}`).setThumbnail(interaction.user.displayAvatarURL({ size: 256 })).addFields(fields.map(([name, value]) => ({ name, value, inline: name !== 'دەربارەی من' }))).setFooter({ text: `KRD.DEV • ${interaction.guild.name}` }).setTimestamp();
    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    if (member?.joinedTimestamp) embed.addFields({ name: 'بەروارا چوونەناڤ سێرڤەرێ', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`, inline: true });
    return interaction.reply({ embeds: [embed] });
  }

  if (name === 'serverinfo') {
    const guild = interaction.guild;
    const owner = await guild.fetchOwner().catch(() => null);
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(guild.name)
      .setThumbnail(guild.iconURL({ size: 256 }))
      .addFields(
        { name: 'Owner', value: owner ? `${owner.user.tag}` : 'Unknown', inline: true },
        { name: 'Members', value: `${guild.memberCount}`, inline: true },
        { name: 'Channels', value: `${guild.channels.cache.size}`, inline: true },
        { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
        { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
        { name: 'Server ID', value: guild.id, inline: true },
      ).setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  if (name === 'userinfo') {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(user.tag).setThumbnail(user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: 'Account created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'Joined server', value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'Not in server', inline: true },
        { name: 'User ID', value: user.id, inline: false },
      );
    return interaction.reply({ embeds: [embed] });
  }

  if (name === 'broadcast') {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: 'You need Manage Server permission.', ephemeral: true });
    const channel = interaction.options.getChannel('channel', true);
    const message = interaction.options.getString('message', true);
    const permissions = channel.permissionsFor(interaction.guild.members.me);
    if (!permissions?.has(['ViewChannel', 'SendMessages', 'EmbedLinks'])) return interaction.reply({ content: 'I need View Channel, Send Messages and Embed Links permissions in that channel.', ephemeral: true });
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('📢 Server Announcement').setDescription(message).setFooter({ text: `Posted by ${interaction.user.tag}` }).setTimestamp();
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
    return interaction.reply({ content: `Announcement posted in ${channel}.`, ephemeral: true });
  }

  if (name === 'poll') {
    const question = interaction.options.getString('question', true);
    const options = [1, 2, 3, 4, 5].map(n => interaction.options.getString(`option${n}`)).filter(Boolean);
    const description = options.map((option, index) => `${POLL_EMOJIS[index]}  ${option}`).join('\n');
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`📊 ${question}`).setDescription(description).setFooter({ text: `Poll by ${interaction.user.tag}` }).setTimestamp();
    const message = await interaction.reply({ embeds: [embed], fetchReply: true });
    for (const emoji of POLL_EMOJIS.slice(0, options.length)) await message.react(emoji);
    return;
  }

  if (name === 'giveaway') {
    const sub = interaction.options.getSubcommand();
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: 'You need Manage Server permission.', ephemeral: true });
    if (sub === 'start') {
      const raw = interaction.options.getString('duration', true);
      const duration = parseDuration(raw, { min: 60_000, max: 7 * 86_400_000 });
      if (!duration) return interaction.reply({ content: 'Invalid duration. Use 1m, 30m, 2h or 1d (maximum 7 days).', ephemeral: true });
      const prize = interaction.options.getString('prize', true);
      const winners = interaction.options.getInteger('winners') ?? 1;
      const endsAt = new Date(Date.now() + duration);
      const embed = new EmbedBuilder().setColor(0x9B59B6).setTitle('🎉 KRD.DEV Community Giveaway')
        .setDescription(`**Prize:** ${prize}\n**Winners:** ${winners}\n**Ends:** <t:${Math.floor(endsAt.getTime() / 1000)}:R>\n\nReact with 🎉 to enter. No purchase or payment is required.`)
        .setFooter({ text: `Hosted by ${interaction.user.tag}` });
      const message = await interaction.reply({ embeds: [embed], fetchReply: true });
      await message.react('🎉');
      await createGiveaway({ guildId: interaction.guildId, channelId: interaction.channelId, messageId: message.id, prize, winnerCount: winners, endsAt, createdBy: interaction.user.id });
      await sendLog(interaction.guild, 'Giveaway started', `**Prize:** ${prize}\n**Ends:** <t:${Math.floor(endsAt.getTime() / 1000)}:R>`);
      return;
    }
    if (sub === 'end') {
      const messageId = interaction.options.getString('message_id', true);
      const giveaway = await getGiveaway(messageId, interaction.guildId);
      if (!giveaway) return interaction.reply({ content: 'No active giveaway with that message ID was found.', ephemeral: true });
      await interaction.deferReply({ ephemeral: true });
      await finishGiveaway(context.client, giveaway);
      return interaction.editReply('Giveaway ended.');
    }
  }

  if (name === 'ticketpanel') {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: 'You need Manage Server permission.', ephemeral: true });
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎫 KRD.DEV Support')
      .setDescription('Press the button below to open a private support channel. Please explain your question clearly.');
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket:open').setLabel('Open a ticket').setStyle(ButtonStyle.Primary).setEmoji('🎫'));
    await interaction.channel.send({ embeds: [embed], components: [row] });
    return interaction.reply({ content: 'Ticket panel created.', ephemeral: true });
  }

  if (name === 'suggest') {
    const idea = interaction.options.getString('idea', true);
    const embed = new EmbedBuilder().setColor(0x1ABC9C).setTitle('💡 Community Suggestion').setDescription(idea)
      .setFooter({ text: `Suggested by ${interaction.user.tag} • ${interaction.user.id}` }).setTimestamp();
    const message = await interaction.reply({ embeds: [embed], fetchReply: true });
    await message.react('👍');
    await message.react('👎');
    return;
  }
  return false;
}
