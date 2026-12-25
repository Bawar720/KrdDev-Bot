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
      const createdSec = Math.floor(member.user.createdTimestamp / 1000);
      const embed = new EmbedBuilder()
        .setColor(0x10B981)
        .setAuthor({
          name: `${member.guild.name} • KRD.DEV`,
          iconURL: member.guild.iconURL({ size: 256 }) || undefined,
        })
        .setTitle(`✨ بخێرهاتی ${member.user.username}!`)
        .setDescription(
          `سلاڤ ${member}، ب خێر هاتی بۆ کۆمەڵگەها **${member.guild.name}**.\n` +
          `هیڤیدارین دەمەکێ خۆش و پڕ مفا ل گەل مە ببۆرینی.`,
        )
        .setThumbnail(member.user.displayAvatarURL({ size: 512 }))
        .addFields(
          { name: '👤 ئەندام', value: `${member.user.tag}\n\`${member.id}\``, inline: true },
          { name: '👥 ژمارەیا ئەندامان', value: `**#${member.guild.memberCount.toLocaleString('en-US')}**`, inline: true },
          { name: '🗓️ دروستبوونا ئەکاونتێ', value: `<t:${createdSec}:D>\n<t:${createdSec}:R>`, inline: true },
        )
        .setFooter({ text: 'KRD.DEV Community • Welcome System' })
        .setTimestamp();
      await channel.send({ embeds: [embed], allowedMentions: { users: [member.id] } }).catch(() => {});
    }
  }
  await sendLog(
    member.guild,
    '📥 Member joined',
    `**Member:** ${member.user.tag} (\`${member.id}\`)\n**Member #:** ${member.guild.memberCount}\n**Account created:** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
    0x10B981,
  );
}

export async function onGuildMemberRemove(member) {
  const settings = await getGuildSettings(member.guild.id);
  if (settings.goodbye_channel_id) {
    const channel = await member.guild.channels.fetch(settings.goodbye_channel_id).catch(() => null);
    if (channel?.isTextBased()) {
      const embed = new EmbedBuilder()
        .setColor(0x64748B)
        .setAuthor({
          name: `${member.guild.name} • KRD.DEV`,
          iconURL: member.guild.iconURL({ size: 256 }) || undefined,
        })
        .setTitle('👋 ماڵئاوا')
        .setDescription(`**${member.user.tag}** ژ سێرڤەرا **${member.guild.name}** دەرکەفت.`)
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: '🆔 ID', value: `\`${member.id}\``, inline: true },
          { name: '👥 ئەندامێن ماین', value: `**${member.guild.memberCount.toLocaleString('en-US')}**`, inline: true },
        )
        .setFooter({ text: 'KRD.DEV Community • Goodbye System' })
        .setTimestamp();
      await channel.send({ embeds: [embed], allowedMentions: { parse: [] } }).catch(() => {});
    }
  }
  await sendLog(member.guild, '📤 Member left', `**Member:** ${member.user.tag} (\`${member.id}\`)`, 0x95A5A6);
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
    await sendLog(after.guild, 'Member nickname changed', `**Member:** ${after.user.tag}\n**Before:** ${before.nickname || before.user.username}\n**After:** ${after.nickname || after.user.username}`, 0x3498DB);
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

export async function onGuildBanAdd(ban) {
  await sendLog(ban.guild, 'Member banned', `**Member:** ${ban.user.tag} (${ban.user.id})`, 0xE74C3C);
}

export async function onGuildBanRemove(ban) {
  await sendLog(ban.guild, 'Member unbanned', `**Member:** ${ban.user.tag} (${ban.user.id})`, 0x2ECC71);
}

export async function onChannelCreate(channel) {
  if (channel.guild) await sendLog(channel.guild, 'Channel created', `**Channel:** ${channel.name} (${channel.id})`, 0x2ECC71);
}

export async function onChannelDelete(channel) {
  if (channel.guild) await sendLog(channel.guild, 'Channel deleted', `**Channel:** ${channel.name} (${channel.id})`, 0xE74C3C);
}

export async function onChannelUpdate(before, after) {
  if (!after.guild) return;
  const changes = [];
  if (before.name !== after.name) changes.push(`**Name:** ${before.name} → ${after.name}`);
  if (before.parentId !== after.parentId) changes.push(`**Category:** ${before.parentId ?? 'None'} → ${after.parentId ?? 'None'}`);
  if (changes.length) await sendLog(after.guild, 'Channel updated', `**Channel ID:** ${after.id}\n${changes.join('\n')}`, 0xF1C40F);
}
