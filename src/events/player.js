import { logger } from '../utils/logger.js';

export function registerPlayerEvents(player) {
  player.events.on('playerStart', async (queue, track) => {
    logger.info('Music playback started', { guildId: queue.guild.id, title: track.title });
    const channel = queue.metadata?.channel;
    if (channel?.isTextBased()) {
      await channel.send({ content: `🎶 Now playing: **${track.title}**`, allowedMentions: { parse: [] } }).catch(() => {});
    }
  });

  player.events.on('playerError', (queue, error, track) => {
    logger.error('Music player error', { guildId: queue?.guild?.id, track: track?.title, error });
    const channel = queue?.metadata?.channel;
    if (channel?.isTextBased()) channel.send('⚠️ There was a problem playing that track.').catch(() => {});
  });

  player.events.on('error', (queue, error) => logger.error('Music queue error', { guildId: queue?.guild?.id, error }));
}
