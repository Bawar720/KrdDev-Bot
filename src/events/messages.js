import { PermissionFlagsBits } from 'discord.js';
import { addXp, getGuildSettings } from '../database.js';
import { sendLog } from '../utils/logging.js';
import { logger } from '../utils/logger.js';
import { handlePrefixMessage } from '../commands/prefix.js';

const messageWindows = new Map();
const lastXpAt = new Map();
const lastSpamAction = new Map();
const PREFIX_COMMAND_RE = /^(krd|kd|kr)(?:\s|$)/i;

export async function onMessageCreate(message, player) {
  if (!message.guild || message.author.bot) return;
  const trimmed = message.content?.trim() || '';
  const isPrefixCmd = PREFIX_COMMAND_RE.test(trimmed);

  try {
    const handled = await handlePrefixMessage(message, player);
    if (handled && isPrefixCmd) {
      await sendLog(
        message.guild,
        '⌨️ Command used',
        `**User:** ${message.author.tag} (\`${message.author.id}\`)\n**Channel:** <#${message.channel.id}>\n**Command:** \`${trimmed.slice(0, 400)}\``,
        0x6366F1,
      );
    }
  } catch (error) {
    logger.error('Prefix command failed', { command: message.content?.slice(0, 80), userId: message.author.id, error });
    await sendLog(
      message.guild,
      '⚠️ Command error',
      `**User:** ${message.author.tag} (\`${message.author.id}\`)\n**Channel:** <#${message.channel.id}>\n**Command:** \`${trimmed.slice(0, 300)}\`\n**Error:** ${String(error?.message || error).slice(0, 300)}`,
      0xEF4444,
    );
    await message.reply('⚠️ فەرمان نەهاتە جێبەجێکرن؛ تکایە جارەکا دی هەوڵ بدە.').catch(() => {});
  }

  const key = `${message.guild.id}:${message.author.id}`;
  const now = Date.now();
  if (messageWindows.size > 20_000 || lastXpAt.size > 20_000) {
    for (const [entryKey, time] of lastXpAt) if (now - time > 3_600_000) lastXpAt.delete(entryKey);
    for (const [entryKey, times] of messageWindows) if (!times.length || now - times[times.length - 1] > 60_000) messageWindows.delete(entryKey);
    for (const [entryKey, time] of lastSpamAction) if (now - time > 3_600_000) lastSpamAction.delete(entryKey);
  }

  if (now - (lastXpAt.get(key) ?? 0) >= 60_000) {
    lastXpAt.set(key, now);
    addXp(message.guild.id, message.author.id, 8 + Math.floor(Math.random() * 8)).catch(error => logger.warn('XP award failed', { error }));
  }

  const settings = await getGuildSettings(message.guild.id).catch(() => null);
  if (!settings?.antispam_enabled) return;
  if (message.member?.permissions.has(PermissionFlagsBits.ManageMessages)) return;

  const windowMs = Number(settings.antispam_window_ms) || 7000;
  const limit = Number(settings.antispam_limit) || 6;
  const recent = (messageWindows.get(key) ?? []).filter(time => now - time <= windowMs);
  recent.push(now);
  messageWindows.set(key, recent);

  if (recent.length < limit || now - (lastSpamAction.get(key) ?? 0) < 300_000) return;
  const botMember = message.guild.members.me;
  if (!message.member?.moderatable || !botMember?.permissions.has(PermissionFlagsBits.ModerateMembers)) return;

  lastSpamAction.set(key, now);
  messageWindows.set(key, []);
  await message.member.timeout(5 * 60_000, 'Automatic anti-spam: repeated messages in a short period').catch(error => logger.warn('Anti-spam timeout failed', { error }));
  await message.channel.send({ content: `${message.author}, anti-spam protection applied a 5-minute timeout because of repeated messages.`, allowedMentions: { users: [message.author.id] } }).catch(() => {});
  await sendLog(message.guild, 'Anti-spam action', `**Member:** ${message.author.tag}\n**Action:** 5-minute timeout\n**Reason:** ${limit} messages in approximately ${Math.round(windowMs / 1000)} seconds.`, 0xE67E22);
}

export async function onMessageDelete(message) {
  if (!message.guild) return;
  const author = message.author?.tag ?? 'Unknown / unavailable';
  const content = message.content?.trim() ? message.content.slice(0, 1200) : '[No text content available]';
  await sendLog(message.guild, 'Message deleted', `**Author:** ${author}\n**Channel:** <#${message.channelId}>\n**Content:** ${content}`, 0xE74C3C);
}

export async function onMessageUpdate(before, after) {
  if (!after.guild || after.author?.bot || before.content === after.content) return;
  const oldText = before.content?.slice(0, 900) || '[Unavailable]';
  const newText = after.content?.slice(0, 900) || '[Unavailable]';
  await sendLog(after.guild, 'Message edited', `**Author:** ${after.author?.tag ?? 'Unknown'}\n**Channel:** <#${after.channelId}>\n**Before:** ${oldText}\n**After:** ${newText}`, 0xF1C40F);
}

export async function onMessageBulkDelete(messages, channel) {
  const guild = channel?.guild;
  if (!guild) return;
  await sendLog(guild, 'Bulk messages deleted', `**Channel:** <#${channel.id}>\n**Messages deleted:** ${messages.size}`, 0xE67E22);
}
