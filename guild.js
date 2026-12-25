import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings } from '../database.js';
import { sendLog } from '../utils/logging.js';
import { logger } from '../utils/logger.js';

export async function onGuildMemberAdd(member) {
  const settings = await getGuildSettings(member.guild.id);
  if (settings.autorole_id) {
    const role = await member.guild.roles.fetch(settings.autorole_id).catch(() => null);
    const bot = member.guild.members.me;
    if (role && !role.managed && role.position < bot.roles.highest.position && bot.permissions.has(PermissionFlagsBits.ManageRoles)) {
      await member.roles.add(role, 'KRD.DEV automatic role').catch(error => logger.warn('Autorole assignment failed', { error }));
    }
  }
  if (settings.welcome_channel_id) {
    const channel = await member.guild.channels.fetch(settings.welcome_channel_id).catch(() => null);
    if (channel?.isTextBased()) {
      const embed = new EmbedBuilder().setColor(0x2ECC71).setTitle('Welcome to the server!')
        .setDescription(`Welcome ${member} to **${member.guild.name}**. Please read the server rules and enjoy your stay.`)
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }));
      await channel.send({ embeds: [embed], allowedMentions: { users: [member.id] } }).catch(() => {});
    }
  }
  await sendLog(member.guild, 'Member joined', `**Member:** ${member.user.tag}\n**Account created:** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, 0x2ECC71);
}

export async function onGuildMemberRemove(member) {
  const settings = await getGuildSettings(member.guild.id);
  if (settings.goodbye_channel_id) {
    const channel = await member.guild.channels.fetch(settings.goodbye_channel_id).catch(() => null);
    if (channel?.isTextBased()) {
      await channel.send({ content: `👋 **${member.user.tag}** has left the server.`, allowedMentions: { parse: [] } }).catch(() => {});
    }
  }
  await sendLog(member.guild, 'Member left', `**Member:** ${member.user.tag} (${member.id})`, 0x95A5A6);
}

export async function onGuildMemberUpdate(before, after) {
  const beforeIds = new Set(before.roles.cache.keys());
  const afterIds = new Set(after.roles.cache.keys());
  const added = [...afterIds].filter(id => !beforeIds.has(id)).map(id => after.guild.roles.cache.get(id)?.name).filter(Boolean);
  const removed = [...beforeIds].filter(id => !afterIds.has(id)).map(id => after.guild.roles.cache.get(id)?.name).filter(Boolean);
  if (added.length || removed.length) {
    const changes = [added.length ? `**Added:** ${added.join(', ')}` : '', removed.length ? `**Removed:** ${removed.join(', ')}` : ''].filter(Boolean).join('\n');
    await sendLog(after.guild, 'Member roles updated', `**Member:** ${after.user.tag}\n${changes}`, 0x3498DB);
  }
  if (before.nickname !== after.nickname) {
    await sendLog(after.guild, 'گۆڕینی ناوی ئەندام', `**ئەندام:** ${after.user.tag}\\n**پێشتر:** ${before.nickname ?? 'بێ ناوی تایبەت'}\\n**ئێستا:** ${after.nickname ?? 'بێ ناوی تایبەت'}`, 0x3498DB);
  }
  if (before.communicationDisabledUntilTimestamp !== after.communicationDisabledUntilTimestamp) {
    await sendLog(after.guild, 'Member timeout updated', `**Member:** ${after.user.tag}\n**Timeout until:** ${after.communicationDisabledUntilTimestamp ? `<t:${Math.floor(after.communicationDisabledUntilTimestamp / 1000)}:F>` : 'Removed'}`, 0xE67E22);
  }
}

export async function onVoiceStateUpdate(before, after) {
  if (before.channelId === after.channelId) return;
  const member = after.member ?? before.member;
  if (!member || member.user.bot) return;
  let description;
  if (!before.channel && after.channel) description = `**Member:** ${member.user.tag}\n**Joined:** ${after.channel}`;
  else if (before.channel && !after.channel) description = `**Member:** ${member.user.tag}\n**Left:** ${before.channel}`;
  else description = `**Member:** ${member.user.tag}\n**Moved:** ${before.channel} → ${after.channel}`;
  await sendLog(member.guild, 'Voice channel activity', description, 0x3498DB);
}


export async function onChannelCreate(channel) {
  if (channel.guild) await sendLog(channel.guild, 'چەنەڵ دروستکرا', `**چەنەڵ:** ${channel.name} (<#${channel.id}>)`, 0x2ECC71);
}
export async function onChannelDelete(channel) {
  if (channel.guild) await sendLog(channel.guild, 'چەنەڵ سڕایەوە', `**ناو:** ${channel.name}\n**ID:** ${channel.id}`, 0xE74C3C);
}
export async function onChannelUpdate(before, after) {
  if (!after.guild) return;
  const changes = [];
  if (before.name !== after.name) changes.push(`**ناو:** ${before.name} → ${after.name}`);
  if (before.parentId !== after.parentId) changes.push('**کەتەگۆری:** گۆڕدرا');
  if (before.topic !== after.topic) changes.push('**Topic:** گۆڕدرا');
  if (changes.length) await sendLog(after.guild, 'چەنەڵ نوێکرایەوە', `**چەنەڵ:** <#${after.id}>\n${changes.join('\n')}`, 0xF1C40F);
}
export async function onRoleCreate(role) {
  await sendLog(role.guild, 'ڕۆل دروستکرا', `**ڕۆل:** ${role.name}\n**ID:** ${role.id}`, 0x2ECC71);
}
export async function onRoleDelete(role) {
  await sendLog(role.guild, 'ڕۆل سڕایەوە', `**ڕۆل:** ${role.name}\n**ID:** ${role.id}`, 0xE74C3C);
}
export async function onRoleUpdate(before, after) {
  const changes = [];
  if (before.name !== after.name) changes.push(`**ناو:** ${before.name} → ${after.name}`);
  if (before.hexColor !== after.hexColor) changes.push('**ڕەنگ:** گۆڕدرا');
  if (before.permissions.bitfield !== after.permissions.bitfield) changes.push('**دەسەڵاتەکان:** گۆڕدران');
  if (changes.length) await sendLog(after.guild, 'ڕۆل نوێکرایەوە', `**ڕۆل:** ${after.name}\n${changes.join('\n')}`, 0xF1C40F);
}
export async function onGuildBanAdd(ban) {
  await sendLog(ban.guild, 'ئەندام Ban کرا', `**ئەندام:** ${ban.user.tag}\n**هۆکار:** ${ban.reason ?? 'نەنووسراوە'}`, 0xE74C3C);
}
export async function onGuildBanRemove(ban) {
  await sendLog(ban.guild, 'Ban لە ئەندام لابرا', `**ئەندام:** ${ban.user.tag}`, 0x2ECC71);
}
