import { EmbedBuilder } from 'discord.js';
import { getGuildSettings } from '../database.js';

const LOG_ENV_MAP = {
  vc: 'VC_LOG_CHANNEL_ID',
  msg: 'DELETED_MSG_LOG_CHANNEL_ID',
  invite: 'INVITE_LOG_CHANNEL_ID',
  role: 'ROLE_LOG_CHANNEL_ID',
  general: 'LOG_CHANNEL_ID',
};

const LOG_DB_MAP = {
  vc: 'vc_log_channel_id',
  msg: 'deleted_msg_log_channel_id',
  invite: 'invite_log_channel_id',
  role: 'role_log_channel_id',
  general: 'log_channel_id',
};

export async function sendCategoryLog(guild, category, title, description, color = 0x5865F2, fields = []) {
  try {
    const settings = await getGuildSettings(guild.id);
    const dbCol = LOG_DB_MAP[category];
    const envKey = LOG_ENV_MAP[category];
    const channelId =
      (dbCol && settings?.[dbCol]) ||
      (envKey && process.env[envKey]) ||
      settings?.log_channel_id ||
      process.env.LOG_CHANNEL_ID;

    if (!channelId) return;
    const channel = await guild.channels.fetch(channelId).catch(() => null);
    if (!channel?.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(title)
      .setDescription(String(description).slice(0, 3900))
      .setFooter({ text: `KRD.DEV • ${category.toUpperCase()} LOGS` })
      .setTimestamp();

    if (fields.length) embed.addFields(fields.slice(0, 25));
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  } catch (error) {
    console.warn('Could not send category log:', error.message);
  }
}

export async function sendLog(guild, title, description, color = 0x5865F2) {
  return sendCategoryLog(guild, 'general', title, description, color);
}
