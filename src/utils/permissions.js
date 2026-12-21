import { PermissionFlagsBits } from 'discord.js';

export async function canManageTarget(interaction, targetMember, permission) {
  const actor = await interaction.guild.members.fetch(interaction.user.id);
  const bot = interaction.guild.members.me;
  if (!interaction.memberPermissions?.has(permission)) return 'You do not have permission to do that.';
  if (!targetMember) return 'That member is not in this server.';
  if (targetMember.id === interaction.user.id) return 'You cannot use this action on yourself.';
  if (targetMember.id === interaction.guild.ownerId) return 'The server owner cannot be targeted.';
  if (targetMember.roles.highest.position >= actor.roles.highest.position && interaction.user.id !== interaction.guild.ownerId) {
    return 'Your highest role must be higher than the target member’s highest role.';
  }
  if (targetMember.roles.highest.position >= bot.roles.highest.position) {
    return 'My highest role must be higher than the target member’s highest role.';
  }
  if (permission === PermissionFlagsBits.BanMembers && !targetMember.bannable) return 'I cannot ban this member. Check my Ban Members permission and role position.';
  if (permission === PermissionFlagsBits.KickMembers && !targetMember.kickable) return 'I cannot kick this member. Check my Kick Members permission and role position.';
  if (permission === PermissionFlagsBits.ModerateMembers && !targetMember.moderatable) return 'I cannot timeout this member. Check my Moderate Members permission and role position.';
  return null;
}

export function hasPermission(interaction, permission) {
  return interaction.memberPermissions?.has(permission) ?? false;
}

export { PermissionFlagsBits };
