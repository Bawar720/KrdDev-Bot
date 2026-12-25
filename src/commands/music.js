import { useQueue } from 'discord-player';
import { EmbedBuilder, PermissionsBitField } from 'discord.js';

const youtubePattern = /(?:youtube\.com\/(?:watch\?.*v=|shorts\/|live\/)|youtu\.be\/)/i;
const directAudioPattern = /^https?:\/\/.+\.(mp3|m4a|ogg|opus|wav|flac|aac)(?:\?.*)?$/i;
const blockedDomains = new Set([
  'pornhub.com', 'xvideos.com', 'xnxx.com', 'xhamster.com', 'redtube.com',
  'youporn.com', 'tube8.com', 'spankbang.com', 'pornhd.com', 'onlyfans.com',
  'chaturbate.com', 'stripchat.com', 'livejasmin.com', 'bongacams.com',
]);

function isBlockedAdultUrl(value) {
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/^www\./, '');
    return [...blockedDomains].some(domain => host === domain.trim() || host.endsWith(`.${domain.trim()}`));
  } catch {
    return false;
  }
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
    if (isBlockedAdultUrl(query)) {
      return interaction.reply({ content: 'ئەم جۆرە سەرچاوەیە ڕێگەپێنەدراوە.', ephemeral: true });
    }
    if (youtubePattern.test(query)) {
      return interaction.reply({ content: 'YouTube playback is not supported by the official Discord Player v7 extractors. Use a SoundCloud link or a direct audio-file URL instead.', ephemeral: true });
    }
    const isSoundCloud = /^https?:\/\/(www\.)?soundcloud\.com\//i.test(query);
    if (!isSoundCloud && !directAudioPattern.test(query)) {
      return interaction.reply({ content: 'Please provide a SoundCloud track/playlist URL or a direct audio URL ending in .mp3, .m4a, .ogg, .wav, .flac or .aac.', ephemeral: true });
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
      return interaction.editReply(`🎶 Added **${result.track.title}** to the queue.\n${result.track.url || query}`);
    } catch (error) {
      return interaction.editReply(`I could not play that source: ${String(error.message || error).slice(0, 500)}`);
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
