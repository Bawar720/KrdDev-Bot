import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { addWarning, getWarnings } from '../database.js';
import { canManageTarget } from '../utils/permissions.js';
import { parseDuration, humanDuration } from '../utils/time.js';
import { sendLog } from '../utils/logging.js';

const reasonOr = (value) => value?.trim() || 'No reason provided';

export async function runModeration(interaction) {
  const name = interaction.commandName;
  if (!['ban', 'kick', 'timeout', 'untimeout', 'warn', 'warnings', 'purge', 'clear'].includes(name)) return false;

  if (name === 'purge' || name === 'clear') {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageMessages)) return interaction.reply({ content: 'You need Manage Messages permission.', ephemeral: true });
    const amount = interaction.options.getInteger('amount', true);
    await interaction.deferReply({ ephemeral: true });
    const deleted = await interaction.channel.bulkDelete(amount, true);
    await sendLog(interaction.guild, 'پاککردنەوەی نامەکان', `**Moderator:** ${interaction.user.tag}\n**Channel:** <#${interaction.channelId}>\n**Requested:** ${amount}\n**Deleted:** ${deleted.size}`, 0xE67E22);
    return interaction.editReply(`Deleted **${deleted.size}** recent messages. Messages older than 14 days cannot be bulk-deleted.`);
  }

  const user = interaction.options.getUser('user', true);
  const member = await interaction.guild.members.fetch(user.id).catch(() => null);
  const reason = reasonOr(interaction.options.getString('reason'));

  if (name === 'ban') {
    const error = await canManageTarget(interaction, member, PermissionFlagsBits.BanMembers);
    if (error) return interaction.reply({ content: error, ephemeral: true });
    const deleteDays = interaction.options.getInteger('delete_days') ?? 0;
    await interaction.guild.members.ban(user.id, { reason, deleteMessageSeconds: deleteDays * 86_400 });
    await sendLog(interaction.guild, 'Member banned', `**Member:** ${user.tag}\n**Moderator:** ${interaction.user.tag}\n**Reason:** ${reason}`, 0xE74C3C);
    return interaction.reply({ content: `Banned **${user.tag}**. Reason: ${reason}`, ephemeral: true });
  }

  if (name === 'kick') {
    const error = await canManageTarget(interaction, member, PermissionFlagsBits.KickMembers);
    if (error) return interaction.reply({ content: error, ephemeral: true });
    await member.kick(reason);
    await sendLog(interaction.guild, 'Member kicked', `**Member:** ${user.tag}\n**Moderator:** ${interaction.user.tag}\n**Reason:** ${reason}`, 0xE67E22);
    return interaction.reply({ content: `Kicked **${user.tag}**. Reason: ${reason}`, ephemeral: true });
  }

  if (name === 'timeout') {
    const error = await canManageTarget(interaction, member, PermissionFlagsBits.ModerateMembers);
    if (error) return interaction.reply({ content: error, ephemeral: true });
    const rawDuration = interaction.options.getString('duration', true);
    const duration = parseDuration(rawDuration, { min: 60_000, max: 28 * 86_400_000 });
    if (!duration) return interaction.reply({ content: 'Invalid duration. Use 1m, 10m, 2h, 1d or 1w (maximum 28 days).', ephemeral: true });
    await member.timeout(duration, reason);
    await sendLog(interaction.guild, 'Member timed out', `**Member:** ${user.tag}\n**Duration:** ${humanDuration(duration)}\n**Moderator:** ${interaction.user.tag}\n**Reason:** ${reason}`, 0xE67E22);
    return interaction.reply({ content: `Timed out **${user.tag}** for ${humanDuration(duration)}.`, ephemeral: true });
  }

  if (name === 'untimeout') {
    const error = await canManageTarget(interaction, member, PermissionFlagsBits.ModerateMembers);
    if (error) return interaction.reply({ content: error, ephemeral: true });
    await member.timeout(null, reason);
    await sendLog(interaction.guild, 'Timeout removed', `**Member:** ${user.tag}\n**Moderator:** ${interaction.user.tag}\n**Reason:** ${reason}`, 0x2ECC71);
    return interaction.reply({ content: `Removed timeout from **${user.tag}**.`, ephemeral: true });
  }

  if (name === 'warn') {
    const error = await canManageTarget(interaction, member, PermissionFlagsBits.ManageMessages);
    if (error) return interaction.reply({ content: error, ephemeral: true });
    const warning = await addWarning({ guildId: interaction.guildId, userId: user.id, moderatorId: interaction.user.id, reason });
    await sendLog(interaction.guild, 'Member warned', `**Member:** ${user.tag}\n**Moderator:** ${interaction.user.tag}\n**Warning ID:** ${warning.id}\n**Reason:** ${reason}`, 0xF1C40F);
    return interaction.reply({ content: `Warning **#${warning.id}** saved for **${user.tag}**.`, ephemeral: true });
  }

  if (name === 'warnings') {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageMessages)) return interaction.reply({ content: 'You need Manage Messages permission.', ephemeral: true });
    const warnings = await getWarnings(interaction.guildId, user.id);
    const embed = new EmbedBuilder().setColor(0xF1C40F).setTitle(`Warnings — ${user.tag}`);
    if (!warnings.length) embed.setDescription('No warnings recorded for this member.');
    else embed.setDescription(warnings.map(w => `**#${w.id}** — ${w.reason}\nModerator: <@${w.moderator_id}> • <t:${Math.floor(new Date(w.created_at).getTime() / 1000)}:R>`).join('\n\n'));
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
  return false;
}
