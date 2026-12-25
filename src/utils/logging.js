import { EmbedBuilder } from 'discord.js';
import { getGuildSettings } from '../database.js';

export async function sendLog(guild, title, description, color = 0x5865F2) {
  try {
    const settings = await getGuildSettings(guild.id);
    if (!settings.log_channel_id) return;
    const channel = await guild.channels.fetch(settings.log_channel_id).catch(() => null);
    if (!channel?.isTextBased()) return;
    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(title)
      .setDescription(String(description).slice(0, 3900))
      .setTimestamp();
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  } catch (error) {
    console.warn('Could not send server log:', error.message);
  }
}
