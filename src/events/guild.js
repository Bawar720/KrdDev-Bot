import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings } from '../database.js';
import { sendCategoryLog } from '../utils/logging.js';
import { logger } from '../utils/logger.js';

const guildInviteCache = new Map();

export async function primeGuildInvites(guild) {
  try {
    if (!guild.members.me?.permissions.has(PermissionFlagsBits.ManageGuild)) return;
    const invites = await guild.invites.fetch();
    const map = new Map();
    invites.forEach(inv => map.set(inv.code, { uses: inv.uses ?? 0, inviterId: inv.inviter?.id ?? null, inviterTag: inv.inviter?.tag ?? null }));
    guildInviteCache.set(guild.id, map);
  } catch {}
}

export async function onInviteCreate(invite) {
  if (!invite.guild) return;
  const map = guildInviteCache.get(invite.guild.id) ?? new Map();
  map.set(invite.code, { uses: invite.uses ?? 0, inviterId: invite.inviter?.id ?? null, inviterTag: invite.inviter?.tag ?? null });
  guildInviteCache.set(invite.guild.id, map);

  await sendCategoryLog(
    invite.guild,
    'invite',
    '🔗 Invite link created',
    `لینکەکا نوو یا داخیلکرنێ هاتە چێکرن.`,
    0x3B82F6,
    [
      { name: '👤 Created by', value: invite.inviter ? `${invite.inviter.tag} (\`${invite.inviter.id}\`)` : 'Unknown', inline: true },
      { name: '💬 Channel', value: invite.channel ? `${invite.channel}` : 'Unknown', inline: true },
      { name: '🔑 Code', value: `\`${invite.code}\``, inline: true },
    ],
  );
}

export async function onGuildMemberAdd(member) {
  const settings = await getGuildSettings(member.guild.id);

  // Invite tracker
  let usedInvite = null;
  try {
    if (member.guild.members.me?.permissions.has(PermissionFlagsBits.ManageGuild)) {
      const freshInvites = await member.guild.invites.fetch();
      const oldMap = guildInviteCache.get(member.guild.id) ?? new Map();
      const newMap = new Map();
      freshInvites.forEach(inv => {
        const uses = inv.uses ?? 0;
        const prev = oldMap.get(inv.code);
        if (prev && uses > prev.uses) usedInvite = inv;
        newMap.set(inv.code, { uses, inviterId: inv.inviter?.id ?? null, inviterTag: inv.inviter?.tag ?? null });
      });
      guildInviteCache.set(member.guild.id, newMap);
    }
  } catch {}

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
        .setAuthor({ name: member.guild.name, iconURL: member.guild.iconURL({ size: 256 }) || undefined })
        .setTitle(`✨ بخێرهاتی ${member.user.username}!`)
        .setDescription(
          `سلاڤ ${member}، ب خێر هاتی بۆ کۆمەڵگەها **${member.guild.name}**.\n` +
          `هیڤیدارین دەمەکێ خۆش و پڕ مفا ببۆرینی.`,
        )
        .setThumbnail(member.user.displayAvatarURL({ size: 512 }))
        .addFields(
          { name: '👤 ئەندام', value: `${member.user.tag}\n\`${member.id}\``, inline: true },
          { name: '👥 ژمارەیا ئەندامان', value: `**#${member.guild.memberCount.toLocaleString('en-US')}**`, inline: true },
          { name: '🗓️ دروستبوونا ئەکاونتێ', value: `<t:${createdSec}:D>\n<t:${createdSec}:R>`, inline: true },
        )
        .setFooter({ text: 'KRD.DEV • Welcome' })
        .setTimestamp();
      await channel.send({ embeds: [embed], allowedMentions: { users: [member.id] } }).catch(() => {});
    }
  }

  await sendCategoryLog(
    member.guild,
    'invite',
    '📥 Member joined via invite',
    `ئەندامەکێ نوو هاتە ناڤ سێرڤەرێ.`,
    0x10B981,
    [
      { name: '👤 Member', value: `${member.user.tag} (\`${member.id}\`)`, inline: true },
      { name: '🔗 Invited by', value: usedInvite?.inviter ? `${usedInvite.inviter.tag} (\`${usedInvite.inviter.id}\`)` : 'Unknown / Vanity', inline: true },
      { name: '🔑 Code / Uses', value: usedInvite ? `\`${usedInvite.code}\` (${usedInvite.uses} uses)` : '—', inline: true },
    ],
  );
}

export async function onGuildMemberRemove(member) {
  const settings = await getGuildSettings(member.guild.id);
  if (settings.goodbye_channel_id) {
    const channel = await member.guild.channels.fetch(settings.goodbye_channel_id).catch(() => null);
    if (channel?.isTextBased()) {
      const embed = new EmbedBuilder()
        .setColor(0x475569)
        .setAuthor({ name: member.guild.name, iconURL: member.guild.iconURL({ size: 256 }) || undefined })
        .setTitle('👋 ماڵئاوا')
        .setDescription(`**${member.user.tag}** ژ سێرڤەرا **${member.guild.name}** دەرکەفت.`)
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: '🆔 ID', value: `\`${member.id}\``, inline: true },
          { name: '👥 ئەندامێن ماین', value: `**${member.guild.memberCount.toLocaleString('en-US')}**`, inline: true },
        )
        .setFooter({ text: 'KRD.DEV • Goodbye' })
        .setTimestamp();
      await channel.send({ embeds: [embed], allowedMentions: { parse: [] } }).catch(() => {});
    }
  }
}

export async function onGuildMemberUpdate(before, after) {
  const beforeIds = new Set(before.roles.cache.keys());
  const afterIds = new Set(after.roles.cache.keys());
  const added = [...afterIds].filter(id => !beforeIds.has(id)).map(id => after.guild.roles.cache.get(id)?.name).filter(Boolean);
  const removed = [...beforeIds].filter(id => !afterIds.has(id)).map(id => after.guild.roles.cache.get(id)?.name).filter(Boolean);

  if (added.length) {
    await sendCategoryLog(
      after.guild,
      'role',
      '➕ Role added',
      `ڕۆل بۆ ئەندامی هاتە زێدەکرن.`,
      0x10B981,
      [
        { name: '👤 Member', value: `${after.user.tag} (\`${after.id}\`)`, inline: true },
        { name: '🎭 Roles', value: added.map(r => `\`${r}\``).join(', '), inline: false },
      ],
    );
  }
  if (removed.length) {
    await sendCategoryLog(
      after.guild,
      'role',
      '➖ Role removed',
      `ڕۆل ژ ئەندامی هاتە لادان.`,
      0xEF4444,
      [
        { name: '👤 Member', value: `${after.user.tag} (\`${after.id}\`)`, inline: true },
        { name: '🎭 Roles', value: removed.map(r => `\`${r}\``).join(', '), inline: false },
      ],
    );
  }
}

export async function onVoiceStateUpdate(before, after) {
  if (before.channelId === after.channelId) return;
  const member = after.member ?? before.member;
  if (!member || member.user.bot) return;

  if (!before.channel && after.channel) {
    await sendCategoryLog(member.guild, 'vc', '🔊 Joined VC', `**Member:** ${member.user.tag} (\`${member.id}\`)\n**Channel:** ${after.channel}`, 0x10B981);
  } else if (before.channel && !after.channel) {
    await sendCategoryLog(member.guild, 'vc', '🔇 Left VC', `**Member:** ${member.user.tag} (\`${member.id}\`)\n**Channel:** ${before.channel}`, 0xEF4444);
  } else {
    await sendCategoryLog(member.guild, 'vc', '🔁 Moved VC', `**Member:** ${member.user.tag} (\`${member.id}\`)\n**From:** ${before.channel}\n**To:** ${after.channel}`, 0x3B82F6);
  }
}

export async function onGuildBanAdd() {}
export async function onGuildBanRemove() {}
export async function onChannelCreate() {}
export async function onChannelDelete() {}
export async function onChannelUpdate() {}
