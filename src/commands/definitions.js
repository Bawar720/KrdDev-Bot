import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} from 'discord.js';

const commands = [
  new SlashCommandBuilder().setName('ping').setDescription('Check the bot response time.'),
  new SlashCommandBuilder().setName('help').setDescription('Show KRD.DEV bot commands.'),
  new SlashCommandBuilder().setName('serverinfo').setDescription('Show information about this server.'),
  new SlashCommandBuilder().setName('userinfo').setDescription('Show information about a member.')
    .addUserOption(o => o.setName('user').setDescription('Member to inspect.')),

  new SlashCommandBuilder().setName('ban').setDescription('Ban a member from this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName('user').setDescription('Member to ban.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for the ban.').setMaxLength(500))
    .addIntegerOption(o => o.setName('delete_days').setDescription('Delete recent message history (0–7 days).').setMinValue(0).setMaxValue(7)),
  new SlashCommandBuilder().setName('kick').setDescription('Kick a member from this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName('user').setDescription('Member to kick.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for the kick.').setMaxLength(500)),
  new SlashCommandBuilder().setName('timeout').setDescription('Temporarily prevent a member from chatting.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('Member to timeout.').setRequired(true))
    .addStringOption(o => o.setName('duration').setDescription('Examples: 10m, 2h, 1d (maximum 28d).').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for the timeout.').setMaxLength(500)),
  new SlashCommandBuilder().setName('untimeout').setDescription('Remove a member timeout.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('Member to untimeout.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for removing timeout.').setMaxLength(500)),
  new SlashCommandBuilder().setName('warn').setDescription('Add a moderation warning to a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addUserOption(o => o.setName('user').setDescription('Member to warn.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Warning reason.').setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName('warnings').setDescription('View a member’s recent warnings.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addUserOption(o => o.setName('user').setDescription('Member whose warnings you want to view.').setRequired(true)),
  new SlashCommandBuilder().setName('purge').setDescription('Delete recent messages in this channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName('amount').setDescription('Number of messages (1–100).').setRequired(true).setMinValue(1).setMaxValue(100)),

  new SlashCommandBuilder().setName('config').setDescription('Configure server features.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName('logs').setDescription('Set the moderation and event log channel.')
      .addChannelOption(o => o.setName('channel').setDescription('Log channel.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('welcome').setDescription('Set the welcome channel.')
      .addChannelOption(o => o.setName('channel').setDescription('Welcome channel.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('goodbye').setDescription('Set the goodbye channel.')
      .addChannelOption(o => o.setName('channel').setDescription('Goodbye channel.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('autorole').setDescription('Set the role given to new members.')
      .addRoleOption(o => o.setName('role').setDescription('Role to assign automatically.').setRequired(true)))
    .addSubcommand(s => s.setName('antispam').setDescription('Enable or disable basic anti-spam protection.')
      .addBooleanOption(o => o.setName('enabled').setDescription('Turn anti-spam on or off.').setRequired(true))
      .addIntegerOption(o => o.setName('limit').setDescription('Messages allowed in the time window (3–12).').setMinValue(3).setMaxValue(12))),

  new SlashCommandBuilder().setName('role').setDescription('Add or remove a role from a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(s => s.setName('add').setDescription('Give a role to a member.')
      .addUserOption(o => o.setName('user').setDescription('Target member.').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('Role to give.').setRequired(true)))
    .addSubcommand(s => s.setName('remove').setDescription('Remove a role from a member.')
      .addUserOption(o => o.setName('user').setDescription('Target member.').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('Role to remove.').setRequired(true))),
  new SlashCommandBuilder().setName('rolepanel').setDescription('Create a button that members can press to toggle a role.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption(o => o.setName('role').setDescription('Role members can self-assign.').setRequired(true))
    .addStringOption(o => o.setName('title').setDescription('Panel title.').setMaxLength(100))
    .addStringOption(o => o.setName('description').setDescription('Panel description.').setMaxLength(800)),

  new SlashCommandBuilder().setName('broadcast').setDescription('Post an announcement in a selected channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o => o.setName('channel').setDescription('Destination text channel.').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .addStringOption(o => o.setName('message').setDescription('Announcement text.').setRequired(true).setMaxLength(1800)),
  new SlashCommandBuilder().setName('poll').setDescription('Create a reaction poll (2–5 choices).')
    .addStringOption(o => o.setName('question').setDescription('Poll question.').setRequired(true).setMaxLength(250))
    .addStringOption(o => o.setName('option1').setDescription('First choice.').setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName('option2').setDescription('Second choice.').setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName('option3').setDescription('Third choice (optional).').setMaxLength(80))
    .addStringOption(o => o.setName('option4').setDescription('Fourth choice (optional).').setMaxLength(80))
    .addStringOption(o => o.setName('option5').setDescription('Fifth choice (optional).').setMaxLength(80)),
  new SlashCommandBuilder().setName('giveaway').setDescription('Manage free community giveaways.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName('start').setDescription('Start a free giveaway; no purchase or payment is required.')
      .addStringOption(o => o.setName('duration').setDescription('Examples: 30m, 2h, 1d (maximum 7d).').setRequired(true))
      .addStringOption(o => o.setName('prize').setDescription('Giveaway prize.').setRequired(true).setMaxLength(150))
      .addIntegerOption(o => o.setName('winners').setDescription('Number of winners (1–5).').setMinValue(1).setMaxValue(5)))
    .addSubcommand(s => s.setName('end').setDescription('End a giveaway early.')
      .addStringOption(o => o.setName('message_id').setDescription('Giveaway message ID.').setRequired(true))),
  new SlashCommandBuilder().setName('ticketpanel').setDescription('Post a button for private support tickets.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('suggest').setDescription('Send a suggestion to the community.')
    .addStringOption(o => o.setName('idea').setDescription('Your suggestion.').setRequired(true).setMaxLength(1200)),

  new SlashCommandBuilder().setName('daily').setDescription('Claim your daily KRD coins.'),
  new SlashCommandBuilder().setName('work').setDescription('Complete a small task to earn KRD coins.'),
  new SlashCommandBuilder().setName('profile').setDescription('View your community profile.')
    .addUserOption(o => o.setName('user').setDescription('Member profile to view.')),
  new SlashCommandBuilder().setName('leaderboard').setDescription('View the server XP leaderboard.'),
  new SlashCommandBuilder().setName('trivia').setDescription('Answer a quick trivia question and earn a small reward.'),

  new SlashCommandBuilder().setName('play').setDescription('Play SoundCloud tracks or direct audio URLs in your voice channel.')
    .addStringOption(o => o.setName('query').setDescription('SoundCloud URL or direct audio file URL.').setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName('pause').setDescription('Pause the current music.'),
  new SlashCommandBuilder().setName('resume').setDescription('Resume the current music.'),
  new SlashCommandBuilder().setName('skip').setDescription('Skip the current track.'),
  new SlashCommandBuilder().setName('stop').setDescription('Stop music and clear the queue.'),
  new SlashCommandBuilder().setName('queue').setDescription('Show the current music queue.'),
  new SlashCommandBuilder().setName('nowplaying').setDescription('Show the currently playing track.'),
  new SlashCommandBuilder().setName('volume').setDescription('Set music volume (1–100).')
    .addIntegerOption(o => o.setName('amount').setDescription('Volume percentage.').setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder().setName('leave').setDescription('Make the bot leave your voice channel.'),
];

export const commandData = commands.map(command => command.toJSON());
