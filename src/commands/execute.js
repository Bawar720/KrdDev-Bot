import { runModeration } from './moderation.js';
import { runCommunity } from './community.js';
import { runRolesAndConfig } from './roles.js';
import { runEconomy } from './economy.js';
import { runMusic } from './music.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import { hasSensitivePermissions } from '../utils/roles.js';

export async function executeCommand(interaction, context) {
  if (interaction.commandName === 'krd') {
    const sub = interaction.options.getSubcommand();
    const alias = ({ help: 'help', p: 'play', cf: 'coinflip', coinflip: 'coinflip', guess: 'guess', trivia: 'trivia', riddle: 'riddle', dice: 'dice', daily: 'daily', work: 'work', balance: 'balance', leaderboard: 'leaderboard', cv: 'cv' })[sub];
    const aliased = new Proxy(interaction, { get(target, prop) {
      if (prop === 'commandName') return alias;
      if (prop === 'options') return new Proxy(target.options, { get(opts, key) {
        if (key === 'getString') return (name, required) => opts.getString(name === 'query' ? 'url' : name, required);
        const value = Reflect.get(opts, key, opts);
        return typeof value === 'function' ? value.bind(opts) : value;
      }});
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }});
    for (const handler of [runCommunity, runEconomy, (i) => runMusic(i, context.player)]) {
      const handled = await handler(aliased, context);
      if (handled !== false) return handled;
    }
  }
  for (const handler of [runModeration, runRolesAndConfig, runCommunity, runEconomy, (i) => runMusic(i, context.player)]) {
    const handled = await handler(interaction, context);
    if (handled !== false) return;
  }
  if (interaction.commandName === 'ping') {
    const latency = Math.max(0, Date.now() - interaction.createdTimestamp);
    return interaction.reply({ content: `🏓 Pong! API latency: **${Math.round(context.client.ws.ping)}ms** • Response: **${latency}ms**`, ephemeral: true });
  }
  return interaction.reply({ content: 'This command is not available. Try `/help`.', ephemeral: true });
}

export async function handlePersistentButton(interaction, context) {
  if (!interaction.isButton()) return false;
  if (interaction.customId.startsWith('trivia:') || interaction.customId.startsWith('game:')) {
    const { handleGameButton } = await import('./economy.js');
    return handleGameButton(interaction);
  }

  if (interaction.customId.startsWith('role:toggle:')) {
    const roleId = interaction.customId.split(':')[2];
    const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    if (!role || !member) {
      await interaction.reply({ content: 'That role is no longer available.', ephemeral: true });
      return true;
    }
    const botHighest = interaction.guild.members.me.roles.highest.position;
    if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageRoles) || role.managed || role.id === interaction.guild.id || role.position >= botHighest || hasSensitivePermissions(role)) {
      await interaction.reply({ content: 'I cannot manage this role. Please tell a server administrator.', ephemeral: true });
      return true;
    }
    if (member.roles.cache.has(role.id)) {
      await member.roles.remove(role, 'Self-role button');
      await interaction.reply({ content: `Removed **${role.name}** from your roles.`, ephemeral: true });
    } else {
      await member.roles.add(role, 'Self-role button');
      await interaction.reply({ content: `Added **${role.name}** to your roles.`, ephemeral: true });
    }
    return true;
  }

  if (interaction.customId === 'ticket:open') {
    const guild = interaction.guild;
    const existing = guild.channels.cache.find(channel => channel.type === ChannelType.GuildText && channel.topic === `ticket-owner:${interaction.user.id}`);
    if (existing) {
      await interaction.reply({ content: `You already have an open ticket: ${existing}`, ephemeral: true });
      return true;
    }
    const bot = guild.members.me;
    if (!bot.permissions.has(PermissionFlagsBits.ManageChannels)) {
      await interaction.reply({ content: 'I need Manage Channels permission to create tickets.', ephemeral: true });
      return true;
    }
    await interaction.deferReply({ ephemeral: true });
    const safeName = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 18) || 'member';
    const staffOverwrites = [...guild.roles.cache.values()]
      .filter(role => role.id !== guild.roles.everyone.id && (
        role.permissions.has(PermissionFlagsBits.ManageChannels) ||
        role.permissions.has(PermissionFlagsBits.ManageGuild) ||
        role.permissions.has(PermissionFlagsBits.ManageMessages) ||
        role.permissions.has(PermissionFlagsBits.ModerateMembers)
      ))
      .map(role => ({ id: role.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] }));
    const channel = await guild.channels.create({
      name: `ticket-${safeName}`,
      type: ChannelType.GuildText,
      topic: `ticket-owner:${interaction.user.id}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: ['ViewChannel'] },
        ...staffOverwrites,
        { id: interaction.user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'AttachFiles'] },
        { id: bot.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageChannels'] },
      ],
    });
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('Support ticket opened')
      .setDescription(`Hello ${interaction.user}, please describe what you need help with. A staff member will respond when available.`);
    const close = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket:close').setLabel('Close ticket').setStyle(ButtonStyle.Danger));
    await channel.send({ content: `<@${interaction.user.id}>`, embeds: [embed], components: [close], allowedMentions: { users: [interaction.user.id] } });
    await interaction.editReply(`Your private ticket is ready: ${channel}`);
    return true;
  }

  if (interaction.customId === 'ticket:close') {
    const ownerId = interaction.channel?.topic?.startsWith('ticket-owner:') ? interaction.channel.topic.slice('ticket-owner:'.length) : null;
    const allowed = ownerId === interaction.user.id || interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) || interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild);
    if (!allowed) {
      await interaction.reply({ content: 'Only the ticket creator or a member with Manage Channels can close this ticket.', ephemeral: true });
      return true;
    }
    await interaction.reply({ content: 'This ticket will be closed.', ephemeral: true });
    const channel = interaction.channel;
    setTimeout(() => channel.delete('Ticket closed').catch(() => {}), 1500);
    return true;
  }
  return false;
}
