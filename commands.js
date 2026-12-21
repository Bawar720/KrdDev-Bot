import {
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';

export const commands = [
  new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show the KRD-DEV bot command list.')
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check whether the bot is online.')
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Show information about this server.')
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Show information about a server member.')
    .addUserOption((option) => option
      .setName('member')
      .setDescription('The member to inspect; defaults to you.')
      .setRequired(false))
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Show your XP and level, or another member’s.')
    .addUserOption((option) => option
      .setName('member')
      .setDescription('The member to check; defaults to you.')
      .setRequired(false))
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Show the KRD-DEV XP leaderboard.')
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Post an announcement in one selected channel.')
    .addChannelOption((option) => option
      .setName('channel')
      .setDescription('The channel where the announcement should be posted.')
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
      .setRequired(true))
    .addStringOption((option) => option
      .setName('message')
      .setDescription('The announcement text.')
      .setMaxLength(1800)
      .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('reactionrole')
    .setDescription('Create a reaction-role message in this channel.')
    .addRoleOption((option) => option
      .setName('role')
      .setDescription('The role members can get or remove.')
      .setRequired(true))
    .addStringOption((option) => option
      .setName('emoji')
      .setDescription('Use one emoji, for example 💻')
      .setMaxLength(50)
      .setRequired(true))
    .addStringOption((option) => option
      .setName('description')
      .setDescription('Short explanation shown in the role panel.')
      .setMaxLength(300)
      .setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Delete up to 100 recent messages in this channel.')
    .addIntegerOption((option) => option
      .setName('amount')
      .setDescription('Number of messages to delete (1–100).')
      .setMinValue(1)
      .setMaxValue(100)
      .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false),
].map((command) => command.toJSON());
