import { PermissionFlagsBits } from 'discord.js';
import { addXp, getGuildSettings } from '../database.js';
import { sendCategoryLog } from '../utils/logging.js';
import { logger } from '../utils/logger.js';
import { handlePrefixMessage } from '../commands/prefix.js';

const messageWindows = new Map();
const lastXpAt = new Map();
const lastSpamAction = new Map();

export async function onMessageCreate(message, player) {
  if (!message.guild || message.author.bot) return;
  try {
    await handlePrefixMessage(message, player);
  } catch (error) {
    logger.error('Prefix command failed', { command: message.content?.slice(0, 80), userId: message.author.id, error });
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
}

export async function onMessageDelete(message) {
  if (!message.guild || message.author?.bot) return;
  const author = message.author ? `${message.author.tag} (\`${message.author.id}\`)` : 'Unknown';
  const content = message.content?.trim() ? message.content.slice(0, 1200) : '[No text content available]';
  await sendCategoryLog(
    message.guild,
    'msg',
    '🗑️ Message deleted',
    content,
    0xEF4444,
    [
      { name: '👤 Author', value: author, inline: true },
      { name: '💬 Channel', value: `<#${message.channelId}>`, inline: true },
    ],
  );
}

export async function onMessageUpdate() {}
export async function onMessageBulkDelete(messages, channel) {
  const guild = channel?.guild;
  if (!guild) return;
  await sendCategoryLog(
    guild,
    'msg',
    '🧹 Bulk messages deleted',
    `**Channel:** <#${channel.id}>\n**Count:** ${messages.size}`,
    0xF97316,
  );
}
