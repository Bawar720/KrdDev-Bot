import {
  Client,
  Events,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  PermissionFlagsBits,
  Colors,
} from 'discord.js';
import { config } from './config.js';
import { awardXp, flushStore, getLeaderboard, getProfile, getReactionRole, saveReactionRole } from './store.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User],
});

const BRAND = 0x5865F2;

function safeText(value, max = 900) {
  if (!value) return '*No text available*';
  const cleaned = String(value).replace(/@everyone/g, '@\u200beveryone').replace(/@here/g, '@\u200bhere');
  return cleaned.length > max ? `${cleaned.slice(0, max - 3)}...` : cleaned;
}

async function sendLog(guild, embed) {
  if (!config.logChannelId) return;
  try {
    const channel = await guild.channels.fetch(config.logChannelId);
    if (channel?.isTextBased() && channel.send) {
      await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
    }
  } catch (error) {
    console.error('Log channel could not be reached:', error.message);
  }
}

function logEmbed(title, description, color = BRAND) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(safeText(description, 3900))
    .setTimestamp();
}

function emojiKey(value) {
  const custom = value.match(/^<a?:[A-Za-z0-9_]+:(\d+)>$/);
  return custom ? custom[1] : value;
}

function reactionKey(reaction) {
  return reaction.emoji.id || reaction.emoji.name;
}

function xpNeeded(level) {
  return 100 + level * 50;
}

async function handleReaction(reaction, user, shouldAdd) {
  try {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch();
    if (reaction.message.partial) await reaction.message.fetch();

    const messageId = reaction.message.id;
    const record = getReactionRole(messageId);
    if (!record) return;

    const roleId = record.roles?.[reactionKey(reaction)];
    if (!roleId || !reaction.message.guild) return;

    const guild = reaction.message.guild;
    const [member, role] = await Promise.all([
      guild.members.fetch(user.id),
      guild.roles.fetch(roleId),
    ]);

    if (!role || role.managed || role.id === guild.id) return;
    const botMember = guild.members.me;
    if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) return;
    if (role.position >= botMember.roles.highest.position) return;

    if (shouldAdd && !member.roles.cache.has(role.id)) {
      await member.roles.add(role, 'KRD-DEV reaction role');
    } else if (!shouldAdd && member.roles.cache.has(role.id)) {
      await member.roles.remove(role, 'KRD-DEV reaction role removed');
    }
  } catch (error) {
    console.error('Reaction-role action failed:', error.message);
  }
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`KRD-DEV bot is online as ${readyClient.user.tag}`);
  readyClient.user.setPresence({
    activities: [{ name: 'KRD-DEV | /help', type: 0 }],
    status: 'online',
  });
});

client.on(Events.GuildMemberAdd, async (member) => {
  if (config.autoRoleId) {
    try {
      const role = await member.guild.roles.fetch(config.autoRoleId);
      const botMember = member.guild.members.me;
      if (role && !role.managed && botMember?.permissions.has(PermissionFlagsBits.ManageRoles)
        && role.position < botMember.roles.highest.position) {
        await member.roles.add(role, 'KRD-DEV automatic member role');
      }
    } catch (error) {
      console.error('Auto-role failed:', error.message);
    }
  }

  if (config.welcomeChannelId) {
    try {
      const channel = await member.guild.channels.fetch(config.welcomeChannelId);
      if (channel?.isTextBased() && channel.send) {
        const embed = new EmbedBuilder()
          .setColor(BRAND)
          .setTitle('Welcome to KRD-DEV!')
          .setDescription(`Welcome ${member} to **${member.guild.name}**!\n\nRead the rules, introduce yourself, and enjoy the community.`)
          .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
          .setFooter({ text: `Member #${member.guild.memberCount}` })
          .setTimestamp();
        await channel.send({ embeds: [embed], allowedMentions: { users: [member.id] } });
      }
    } catch (error) {
      console.error('Welcome message failed:', error.message);
    }
  }

  await sendLog(member.guild, logEmbed('Member joined', `${member.user.tag} (${member.id}) joined the server.`, Colors.Green));
});

client.on(Events.GuildMemberRemove, async (member) => {
  await sendLog(member.guild, logEmbed('Member left', `${member.user?.tag || 'Unknown user'} (${member.id}) left the server.`, Colors.Orange));
});

client.on(Events.GuildBanAdd, async (ban) => {
  await sendLog(ban.guild, logEmbed('Member banned', `${ban.user.tag} (${ban.user.id}) was banned.\nReason: ${safeText(ban.reason, 500)}`, Colors.Red));
});

client.on(Events.GuildBanRemove, async (ban) => {
  await sendLog(ban.guild, logEmbed('Member unbanned', `${ban.user.tag} (${ban.user.id}) was unbanned.`, Colors.Green));
});

client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  const before = new Set(oldMember.roles.cache.keys());
  const after = new Set(newMember.roles.cache.keys());
  const added = [...after].filter((id) => !before.has(id)).map((id) => newMember.guild.roles.cache.get(id)?.name).filter(Boolean);
  const removed = [...before].filter((id) => !after.has(id)).map((id) => newMember.guild.roles.cache.get(id)?.name).filter(Boolean);
  if (!added.length && !removed.length) return;
  const lines = [];
  if (added.length) lines.push(`**Added:** ${added.join(', ')}`);
  if (removed.length) lines.push(`**Removed:** ${removed.join(', ')}`);
  await sendLog(newMember.guild, logEmbed('Member roles updated', `${newMember.user.tag}\n${lines.join('\n')}`, Colors.Yellow));
});

client.on(Events.MessageDelete, async (message) => {
  if (!message.guild || message.author?.bot) return;
  await sendLog(message.guild, logEmbed(
    'Message deleted',
    `**Author:** ${message.author?.tag || 'Unknown'} (${message.author?.id || 'unknown'})\n**Channel:** ${message.channel}\n**Content:** ${safeText(message.content)}`,
    Colors.Red,
  ));
});

client.on(Events.MessageUpdate, async (oldMessage, newMessage) => {
  if (!newMessage.guild || newMessage.author?.bot || oldMessage.content === newMessage.content) return;
  await sendLog(newMessage.guild, logEmbed(
    'Message edited',
    `**Author:** ${newMessage.author?.tag || 'Unknown'}\n**Channel:** ${newMessage.channel}\n**Before:** ${safeText(oldMessage.content, 700)}\n**After:** ${safeText(newMessage.content, 700)}`,
    Colors.Yellow,
  ));
});

client.on(Events.ChannelCreate, async (channel) => {
  if (channel.guild) await sendLog(channel.guild, logEmbed('Channel created', `**Name:** ${channel.name}\n**ID:** ${channel.id}`, Colors.Green));
});

client.on(Events.ChannelDelete, async (channel) => {
  if (channel.guild) await sendLog(channel.guild, logEmbed('Channel deleted', `**Name:** ${channel.name}\n**ID:** ${channel.id}`, Colors.Red));
});

client.on(Events.RoleCreate, async (role) => {
  await sendLog(role.guild, logEmbed('Role created', `**Role:** ${role.name}\n**ID:** ${role.id}`, Colors.Green));
});

client.on(Events.RoleDelete, async (role) => {
  await sendLog(role.guild, logEmbed('Role deleted', `**Role:** ${role.name}\n**ID:** ${role.id}`, Colors.Red));
});

client.on(Events.MessageReactionAdd, (reaction, user) => handleReaction(reaction, user, true));
client.on(Events.MessageReactionRemove, (reaction, user) => handleReaction(reaction, user, false));

client.on(Events.MessageCreate, async (message) => {
  if (!message.guild || message.author.bot || config.ignoredLevelChannels.has(message.channelId)) return;

  const result = awardXp(message.guild.id, message.author.id, Date.now(), Math.floor(Math.random() * 11) + 10);
  if (!result.awarded || !result.leveledUp) return;

  const destination = config.levelUpChannelId
    ? await message.guild.channels.fetch(config.levelUpChannelId).catch(() => null)
    : message.channel;

  if (destination?.isTextBased() && destination.send) {
    const embed = new EmbedBuilder()
      .setColor(0xF1C40F)
      .setTitle('Level up!')
      .setDescription(`Congratulations ${message.author}! You reached **Level ${result.profile.level}**.`)
      .setThumbnail(message.author.displayAvatarURL({ size: 128 }))
      .setTimestamp();
    await destination.send({ embeds: [embed], allowedMentions: { users: [message.author.id] } }).catch((error) => {
      console.error('Level-up message failed:', error.message);
    });
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  try {
    const { commandName } = interaction;

    if (commandName === 'help') {
      const embed = new EmbedBuilder()
        .setColor(BRAND)
        .setTitle('KRD-DEV Bot | Commands')
        .setDescription([
          '`/ping` — Check bot status',
          '`/serverinfo` — Server information',
          '`/userinfo [member]` — Member information',
          '`/rank [member]` — Level and XP',
          '`/leaderboard` — Top XP members',
          '`/announce channel message` — Admin announcement',
          '`/reactionrole role emoji [description]` — Create a self-role post',
          '`/clear amount` — Clear recent messages',
        ].join('\n'))
        .setFooter({ text: 'KRD.DEV • Community tools' });
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (commandName === 'ping') {
      return interaction.reply({ content: `Pong! API latency: **${client.ws.ping}ms**`, ephemeral: true });
    }

    if (commandName === 'serverinfo') {
      const guild = interaction.guild;
      const owner = await guild.fetchOwner();
      const embed = new EmbedBuilder()
        .setColor(BRAND)
        .setTitle(guild.name)
        .setThumbnail(guild.iconURL({ size: 256 }))
        .addFields(
          { name: 'Owner', value: `${owner.user.tag}`, inline: true },
          { name: 'Members', value: `${guild.memberCount}`, inline: true },
          { name: 'Channels', value: `${guild.channels.cache.size}`, inline: true },
          { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
          { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
          { name: 'Server ID', value: guild.id, inline: true },
        )
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'userinfo') {
      const user = interaction.options.getUser('member') || interaction.user;
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      const embed = new EmbedBuilder()
        .setColor(BRAND)
        .setTitle(`User information: ${user.username}`)
        .setThumbnail(user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: 'Username', value: user.tag, inline: true },
          { name: 'User ID', value: user.id, inline: true },
          { name: 'Account created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: true },
          { name: 'Joined server', value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>` : 'Not a server member', inline: true },
          { name: 'Roles', value: member ? (member.roles.cache.filter((role) => role.id !== interaction.guild.id).map((role) => role.name).slice(0, 15).join(', ') || 'None') : '—' },
        )
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'rank') {
      const user = interaction.options.getUser('member') || interaction.user;
      const profile = getProfile(interaction.guildId, user.id);
      const needed = xpNeeded(profile.level);
      const leaderboard = getLeaderboard(interaction.guildId, 1000);
      const position = leaderboard.findIndex((entry) => entry.userId === user.id) + 1;
      const embed = new EmbedBuilder()
        .setColor(BRAND)
        .setTitle(`${user.username} | Rank`)
        .setThumbnail(user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: 'Level', value: `${profile.level}`, inline: true },
          { name: 'XP', value: `${profile.xp} / ${needed}`, inline: true },
          { name: 'Leaderboard position', value: position ? `#${position}` : 'Unranked', inline: true },
        )
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'leaderboard') {
      const leaders = getLeaderboard(interaction.guildId, 10);
      const lines = await Promise.all(leaders.map(async (entry, index) => {
        const user = await client.users.fetch(entry.userId).catch(() => null);
        return `**${index + 1}.** ${user ? user.username : `Unknown user (${entry.userId})`} — Level **${entry.level}** · ${entry.xp} XP`;
      }));
      const embed = new EmbedBuilder()
        .setColor(BRAND)
        .setTitle('KRD-DEV | XP Leaderboard')
        .setDescription(lines.length ? lines.join('\n') : 'No XP data yet. Start chatting to appear here!')
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'announce') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({ content: 'You need **Manage Server** permission to use this command.', ephemeral: true });
      }
      const channel = interaction.options.getChannel('channel', true);
      const message = interaction.options.getString('message', true);
      if (!channel.isTextBased() || !channel.send) {
        return interaction.reply({ content: 'Choose a text channel.', ephemeral: true });
      }
      const embed = new EmbedBuilder()
        .setColor(BRAND)
        .setTitle('📢 KRD-DEV Announcement')
        .setDescription(safeText(message, 1800))
        .setFooter({ text: `Posted by ${interaction.user.username}` })
        .setTimestamp();
      await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
      return interaction.reply({ content: `Announcement posted in ${channel}.`, ephemeral: true });
    }

    if (commandName === 'reactionrole') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) {
        return interaction.reply({ content: 'You need **Manage Roles** permission to use this command.', ephemeral: true });
      }
      const role = interaction.options.getRole('role', true);
      const emoji = interaction.options.getString('emoji', true).trim();
      const description = interaction.options.getString('description') || 'React below to get this role. Remove your reaction to remove the role.';
      const botMember = interaction.guild.members.me;
      if (role.id === interaction.guild.id || role.managed || !botMember?.permissions.has(PermissionFlagsBits.ManageRoles)
        || role.position >= botMember.roles.highest.position) {
        return interaction.reply({ content: 'I cannot manage that role. Move my bot role above it and check Manage Roles permission.', ephemeral: true });
      }
      const embed = new EmbedBuilder()
        .setColor(BRAND)
        .setTitle('Choose your role')
        .setDescription(`${emoji}  **${role.name}**\n${safeText(description, 300)}`)
        .setFooter({ text: 'React to add the role. Remove your reaction to remove it.' });

      const panel = await interaction.channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
      try {
        await panel.react(emoji);
      } catch {
        await panel.delete().catch(() => {});
        return interaction.reply({ content: 'That emoji is not valid or cannot be used here. Try a standard emoji such as 💻.', ephemeral: true });
      }
      const key = emojiKey(emoji);
      saveReactionRole(panel.id, {
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        roles: { [key]: role.id },
      });
      return interaction.reply({ content: `Reaction-role panel created: ${panel.url}`, ephemeral: true });
    }

    if (commandName === 'clear') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
        return interaction.reply({ content: 'You need **Manage Messages** permission to use this command.', ephemeral: true });
      }
      const amount = interaction.options.getInteger('amount', true);
      const deleted = await interaction.channel.bulkDelete(amount, true);
      return interaction.reply({ content: `Deleted **${deleted.size}** recent messages. Discord does not allow bulk-deleting messages older than 14 days.`, ephemeral: true });
    }
  } catch (error) {
    console.error(`Command /${interaction.commandName} failed:`, error);
    const payload = { content: 'Something went wrong. Check the bot console for details.', ephemeral: true };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload).catch(() => {});
    } else {
      await interaction.reply(payload).catch(() => {});
    }
  }
});

process.on('SIGINT', () => {
  flushStore();
  client.destroy();
  process.exit(0);
});
process.on('SIGTERM', () => {
  flushStore();
  client.destroy();
  process.exit(0);
});

client.login(config.token).catch((error) => {
  console.error('Could not log in. Check DISCORD_TOKEN and bot settings:', error);
  process.exitCode = 1;
});
