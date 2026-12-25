import { useQueue } from 'discord-player';
import { EmbedBuilder, PermissionsBitField } from 'discord.js';

const blockedHosts = new Set(['xnxx.com', 'pornhub.com', 'xvideos.com', 'xhamster.com', 'redtube.com']);
function isBlockedSource(value) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return [...blockedHosts].some(domain => host === domain || host.endsWith(`.${domain}`));
  } catch { return false; }
}

function getQueue() {
  return useQueue();
}

function requireQueue(interaction) {
  const queue = getQueue();
  if (!queue?.currentTrack) {
    interaction.reply({ content: 'There is no active music queue in this server.', ephemeral: true });
    return null;
  }
  return queue;
}

export async function runMusic(interaction, player) {
  const name = interaction.commandName;
  const musicCommands = ['play', 'pause', 'resume', 'skip', 'stop', 'queue', 'nowplaying', 'volume', 'leave'];
  if (!musicCommands.includes(name)) return false;

  if (name === 'play') {
    const voiceChannel = interaction.member.voice?.channel;
    if (!voiceChannel) return interaction.reply({ content: 'Join a voice channel first.', ephemeral: true });
    const permissions = voiceChannel.permissionsFor(interaction.guild.members.me);
    if (!permissions?.has([PermissionsBitField.Flags.Connect, PermissionsBitField.Flags.Speak])) {
      return interaction.reply({ content: 'I need Connect and Speak permissions in your voice channel.', ephemeral: true });
    }
    const query = interaction.options.getString('query', true).trim();
    if (isBlockedSource(query)) {
      return interaction.reply({ content: 'ئەم سەرچاوەیە لە سیستەمی میوزیکی KRD.DEV ڕێگەپێدراو نییە.', ephemeral: true });
    }
    await interaction.deferReply();
    try {
      const result = await player.play(voiceChannel, query, {
        nodeOptions: {
          metadata: { channel: interaction.channel },
          volume: 70,
          leaveOnEmpty: true,
          leaveOnEmptyCooldown: 30_000,
          leaveOnEnd: false,
          leaveOnStop: true,
        },
      });
      return interaction.editReply(`🎶 گۆرانی **${result.track.title}** زیادکرا بۆ ڕیزبەندی.\n${result.track.url || query}`);
    } catch (error) {
      return interaction.editReply(`نەتوانرا ئەم سەرچاوەیە پەخش بکرێت. لەوانەیە ئەکس‌ترەکتەری پێویستی پشتگیری نەکات. هەڵە: ${String(error.message || error).slice(0, 300)}`);
    }
  }

  if (name === 'pause' || name === 'resume') {
    const queue = requireQueue(interaction);
    if (!queue) return;
    if (name === 'pause') await queue.node.setPaused(true);
    else await queue.node.setPaused(false);
    return interaction.reply({ content: name === 'pause' ? '⏸️ Music paused.' : '▶️ Music resumed.' });
  }

  if (name === 'skip') {
    const queue = requireQueue(interaction);
    if (!queue) return;
    await queue.node.skip();
    return interaction.reply('⏭️ Skipped the current track.');
  }

  if (name === 'stop' || name === 'leave') {
    const queue = requireQueue(interaction);
    if (!queue) return;
    await queue.delete();
    return interaction.reply(name === 'stop' ? '⏹️ Music stopped and the queue was cleared.' : '👋 Left the voice channel.');
  }

  if (name === 'queue') {
    const queue = getQueue();
    if (!queue?.currentTrack) return interaction.reply({ content: 'There is no active music queue.', ephemeral: true });
    const upcoming = queue.tracks.toArray().slice(0, 10);
    const lines = upcoming.map((track, index) => `**${index + 1}.** ${track.title} • ${track.duration}`).join('\n');
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎵 Music Queue')
      .setDescription(`**Now playing:** ${queue.currentTrack.title}\n\n${lines || 'No upcoming tracks.'}`)
      .setFooter({ text: `${queue.tracks.size} upcoming track(s)` });
    return interaction.reply({ embeds: [embed] });
  }

  if (name === 'nowplaying') {
    const queue = requireQueue(interaction);
    if (!queue) return;
    const track = queue.currentTrack;
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎧 Now Playing').setDescription(`**[${track.title}](${track.url})**\nDuration: ${track.duration}`);
    if (track.thumbnail) embed.setThumbnail(track.thumbnail);
    return interaction.reply({ embeds: [embed] });
  }

  if (name === 'volume') {
    const queue = requireQueue(interaction);
    if (!queue) return;
    const amount = interaction.options.getInteger('amount', true);
    await queue.node.setVolume(amount);
    return interaction.reply(`🔊 Volume set to **${amount}%**.`);
  }
  return false;
}
