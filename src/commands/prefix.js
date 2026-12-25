import {
  EmbedBuilder,
  PermissionFlagsBits,
} from 'discord.js';
import {
  claimReward, getEconomy, getLeaderboard, grantCoins, transferCoins,
  saveMemberProfile, getMemberProfile,
} from '../database.js';
import { humanDuration } from '../utils/time.js';
import { useQueue } from 'discord-player';

const DAILY_COINS = 100;
const WORK_COINS = [20, 35, 45, 60, 75];
const QUESTIONS = [
  { q: 'کام زمان ل زۆربەیا ماڵپەڕان کارلێکرنێ دروست دکەت؟', a: ['HTML', 'JavaScript', 'CSS'], c: 1 },
  { q: 'کام تاگ ل HTML سەردێڕێ مەزن نیشان ددەت؟', a: ['<h1>', '<head>', '<title>'], c: 0 },
  { q: 'CSS بۆ چی دهێتە بکارئینان؟', a: ['داتابەیس', 'دیزاینا ڕووکارێ', 'هۆستکرنا سێرڤەرێ'], c: 1 },
  { q: 'کام تاگ لینک دروست دکەت؟', a: ['<img>', '<a>', '<p>'], c: 1 },
  { q: 'کام فەرمان ل JavaScript دەقێک نیشان ددەت؟', a: ['console.log()', 'print.page()', 'show.text()'], c: 0 },
  { q: 'HTML کورکراوەیا چییە؟', a: ['HyperText Markup Language', 'HighText Machine Language', 'Home Tool Markup Link'], c: 0 },
  { q: 'Git بۆ چی دهێتە بکارئینان؟', a: ['گۆڕینا وێنە', 'بەڕێڤەبرنا وەشانێن کۆدێ', 'دروستکرنا وێبسایت'], c: 1 },
  { q: 'کام CSS property ڕەنگێ دەقێ دیاری دکەت؟', a: ['font-size', 'color', 'display'], c: 1 },
  { q: 'کام زمان بۆ structure ـا وێبسایتێ دهێتە بکارئینان؟', a: ['HTML', 'Python', 'SQL'], c: 0 },
  { q: 'API چییە؟', a: ['Application Programming Interface', 'Automatic Program Internet', 'Applied Page Index'], c: 0 },
  { q: 'کام JavaScript keyword بۆ گۆڕاوێ نەگۆڕ دهێتە بکارئینان؟', a: ['let', 'const', 'var'], c: 1 },
  { q: 'کام تاگ وێنە ل HTML نیشان ددەت؟', a: ['<image>', '<picture>', '<img>'], c: 2 },
];
const RIDDLES = [
  { q: 'چییە هەرچەندە ژێ ببڕی، درێژتر دبیت؟', a: ['ڕێگا', 'قەڵەم', 'کتێب'], c: 0 },
  { q: 'ددان هەنە، لێ نان ناخۆت؛ چییە؟', a: ['شانە', 'شیر', 'کلیل'], c: 0 },
  { q: 'هەر دچیت، لێ ناگەڕێتەڤە؛ چییە؟', a: ['کات', 'باران', 'با'], c: 0 },
  { q: 'چاڤ هەنە، لێ نابینیت؛ چییە؟', a: ['دەرزی', 'مروڤ', 'پشیلە'], c: 0 },
  { q: 'بێ زمان قسە دکەت؛ چییە؟', a: ['کتێب', 'بەرد', 'پەنجەرە'], c: 0 },
  { q: 'هەرچەندە پڕتر بیت، سوک‌تر دبی؛ چییە؟', a: ['بالۆن', 'سنگ', 'دار'], c: 0 },
  { q: 'ل شەڤێ دەرکەڤیت و ل ڕۆژێ ون دبیت؛ چییە؟', a: ['ئەستێرە', 'گوڵ', 'دار'], c: 0 },
];
const PUBLIC_HELP = [
  ['help / h', 'هەمی فەرمانێن ئەندامان ببینە'],
  ['play / p <url|ناڤ>', 'موزیک ل ڤۆیسێ بلەیزە'],
  ['pause / resume / skip / stop', 'کۆنترۆلا موزیکێ'],
  ['queue / nowplaying / volume <1-100> / leave', 'ڕیزا موزیکێ و دەنگ'],
  ['cv', 'CV ـا خۆ دروست بکە؛ بۆت پرسیارێ دکەت'],
  ['profile [@member]', 'پرۆفایلا CV و KRD ببینە'],
  ['daily / work / balance', 'پارە وەربگرە و باڵانسێ ببینە'],
  ['pay @member <amount>', 'KRD بۆ ئەندامەکێ دی بنێرە'],
  ['leaderboard', 'لیستا پێشەنگێن KRD ببینە'],
  ['trivia / riddle / guess / dice', 'یاری و وەرگرتنا KRD'],
  ['cf / coinflip', 'شێر یان تاسەر هەلبژێرە'],
  ['serverinfo / userinfo [@member]', 'زانیاریێن گشتی یێن سێرڤەر/ئەندام'],
  ['poll <پرسیار> | <هەڵبژاردن> | <هەڵبژاردن>', 'ڕاپرسییەکێ دروست بکە'],
  ['suggest <پێشنیار>', 'پێشنیارێک بنێرە'],
];

const norm = value => String(value ?? '').trim().toLowerCase();
const shuffled = values => [...values].sort(() => Math.random() - 0.5);
const coinText = value => `${Number(value).toLocaleString('en-US')} KRD`;

async function runQuestionGame(message, kind) {
  const item = kind === 'trivia'
    ? QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]
    : kind === 'riddle'
      ? RIDDLES[Math.floor(Math.random() * RIDDLES.length)]
      : null;
  let question, answers, correct, reward;
  if (kind === 'guess') {
    correct = Math.floor(Math.random() * 5) + 1;
    answers = [1, 2, 3, 4, 5].map(String);
    question = `🎯 ژمارەکا نهێنی ژ ١ تا ٥ هەلبژێرە:\n${answers.map(n => `**${n}.** ${n}`).join('　')}`;
    reward = 15;
  } else {
    const order = shuffled([0, 1, 2]);
    answers = order.map(index => item.a[index]);
    correct = order.indexOf(item.c);
    question = `${item.q}\n\n${answers.map((answer, index) => `**${index + 1}.** ${answer}`).join('\n')}`;
    reward = kind === 'trivia' ? 25 : 20;
  }
  const title = kind === 'trivia' ? '🧠 KRD Trivia' : kind === 'riddle' ? '🧩 KRD Matal' : '🎯 KRD Guess';
  await message.reply(`**${title}**\n${question}\n\n${message.author}، ژمارەیا وەڵامێ بنڤیسە (1-${answers.length}). ⏳ 30 چرکە`);
  const collected = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && /^[1-5]$/.test(m.content.trim()),
    max: 1, time: 30_000, errors: ['time'],
  }).catch(() => null);
  if (!collected?.size) return message.reply('⏰ کات تەواو بوو؛ یارییەکە کۆتایی هات. جارەکا دی هەوڵ بدە!');
  const choice = Number(collected.first().content.trim()) - 1;
  const won = kind === 'guess' ? choice + 1 === correct : choice === correct;
  if (won) {
    const balance = await grantCoins(message.guild.id, message.author.id, reward);
    return message.reply(`🎉✨ وەڵاما ڕاستە! **+${reward} KRD** وەرگرتی. باڵانسا تە: **${coinText(balance)}**`);
  }
  const correctText = kind === 'guess' ? String(correct) : answers[correct];
  return message.reply(`💫 ئەڤجار وەڵام خەلەت بوو. وەڵاما ڕاست: **${correctText}**. هیچ KRD ژ تە نەهاتە کەمکرنێ.`);
}

async function runCoinflip(message) {
  await message.reply(`🪙 **Coinflip**\n1️⃣ 🦁 شێر\n2️⃣ ✍️ تاسەر\n\n${message.author}، 1 یان 2 بنڤیسە. 30 چرکە هەیە.`);
  const collected = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && ['1', '2'].includes(m.content.trim()),
    max: 1, time: 30_000, errors: ['time'],
  }).catch(() => null);
  if (!collected?.size) return message.reply('⏰ کات تەواو بوو؛ Coinflip هاتە داخستن.');
  const result = Math.random() < 0.5 ? 1 : 2;
  const won = Number(collected.first().content.trim()) === result;
  return message.reply(`🪙 ${result === 1 ? '🦁 شێر' : '✍️ تاسەر'} هات! ${won ? '🎉 هەڵبژاردنا تە دروست بوو!' : 'جارەکا دی هەوڵ بدە!'} ئەڤ یارییە تەنها بۆ خۆشییە؛ KRD نەدەیت و KRD ژێ ناکرێت.`);
}

async function createCv(message) {
  await message.reply(
    '🪪 **KRD.DEV CV**\n' +
    'تکایە تەنها زانیارییێن گشتی بنێرە؛ ناڤێ تەواو، بەروارێ لەدایکبوونێ، ژمارەی تەلەفۆن و ناونیشانی ورد مەنووسە.\n\n' +
    '**ب ئەڤ ڕیزبەندییێ بنێرە (هەر خانە د ناڤبەرا | دا):**\n' +
    '`Display name | Work | Device (optional) | Spoken languages | Programming languages | Country (optional) | Bio (optional)`\n\n' +
    '**نموونە:**\n' +
    '`Bawar | Web Developer | GT30 Pro | Kurdish, English | HTML, CSS, JavaScript | Kurdistan | I build websites.`\n\n' +
    'تەنها 60 چرکە هەیە؛ CV ـەکەت د پەیامەکا گشتی دا دێ دیار بیت.'
  );
  const collected = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && !m.author.bot,
    max: 1, time: 60_000, errors: ['time'],
  }).catch(() => null);
  if (!collected?.size) return message.reply('⏰ کات تەواو بوو. دەتوانی دووبارە `krd cv` بنڤیسیت.');
  const parts = collected.first().content.split('|').map(value => value.trim());
  if (parts.length < 4 || parts[0].length > 60 || parts[1].length > 120 || parts[2].length > 100 || parts[3].length > 120 || (parts[4] || '').length > 180 || (parts[5] || '').length > 60 || (parts[6] || '').length > 500) {
    return message.reply('❌ شێوازێ نڤیسینێ دروست نەبوو یان دەق زۆر درێژ بوو. `krd cv` دووبارە بکە و خانەکان ب `|` جودا بکە.');
  }
  const bio = (parts[6] || '').replace(/^\(?\s*bio\s*:\s*/i, '').replace(/\)$/, '').trim();
  const profile = {
    displayName: parts[0], work: parts[1], device: parts[2] || null,
    spokenLanguages: parts[3], programmingLanguages: parts[4] || null,
    country: parts[5] || null, bio: bio || null,
  };
  await saveMemberProfile(message.guild.id, message.author.id, profile);
  const embed = buildCvEmbed(message.author, profile);
  return collected.first().reply({ content: `🪪 CV ـا ${message.author} هاتە دروستکرن:`, embeds: [embed], allowedMentions: { users: [message.author.id] } });
}

function buildCvEmbed(user, profile) {
  const embed = new EmbedBuilder().setColor(0x5865F2)
    .setAuthor({ name: profile.display_name || user.username, iconURL: user.displayAvatarURL({ size: 256 }) })
    .setThumbnail(user.displayAvatarURL({ size: 512 }))
    .setDescription(profile.bio || 'KRD.DEV Community Member')
    .addFields(
      { name: '💼 Work', value: profile.work || '—', inline: true },
      { name: '📱 Device', value: profile.device || '—', inline: true },
      { name: '🗣️ Spoken languages', value: profile.spoken_languages || '—', inline: false },
      { name: '💻 Programming languages', value: profile.programming_languages || '—', inline: false },
    );
  if (profile.country) embed.addFields({ name: '🌍 Country / Region', value: profile.country, inline: true });
  embed.setFooter({ text: 'KRD.DEV • Member CV' }).setTimestamp();
  return embed;
}

async function runMusicPrefix(message, player, command, args) {
  const voiceChannel = message.member?.voice?.channel;
  if (command === 'play' || command === 'p') {
    if (!voiceChannel) return message.reply('🎧 پێشتر بچۆ ناڤ کەناڵەکا دەنگی، پاشی `krd p <SoundCloud URL یان ناڤێ گۆرانی>` بنڤیسە.');
    const query = args.join(' ').trim();
    if (!query) return message.reply('❗ بەکارهێنان: `krd p <SoundCloud URL یان ناڤێ گۆرانی>`');
    let parsedUrl = null;
    try { parsedUrl = new URL(query); } catch {}
    if (parsedUrl && !['http:', 'https:'].includes(parsedUrl.protocol)) return message.reply('❌ لینکێ دروست بنێرە.');
    const host = parsedUrl?.hostname.toLowerCase().replace(/^www\./, '') || '';
    const blocked = ['pornhub.com','xvideos.com','xnxx.com','xhamster.com','redtube.com','youporn.com','tube8.com','spankbang.com','pornhd.com','onlyfans.com','chaturbate.com','stripchat.com','livejasmin.com','bongacams.com'];
    if (blocked.some(domain => host === domain || host.endsWith(`.${domain}`))) return message.reply('⛔ ئەم سەرچاوەیە ڕێگەپێنەدراوە.');
    if (/youtube\.com|youtu\.be|tiktok\.com/i.test(query)) return message.reply('⚠️ ئەم build ـە YouTube/TikTok playback پشتگیری ناکەت. SoundCloud یان ناڤێ گۆرانی بکاربهێنە.');
    if (parsedUrl && !/soundcloud\.com$/i.test(host) && !/\.(mp3|m4a|ogg|opus|wav|flac|aac)$/i.test(parsedUrl.pathname)) return message.reply('❌ سەرچاوە پشتگیری نەکراوە؛ SoundCloud یان direct audio URL بکاربهێنە.');
    const permissions = voiceChannel.permissionsFor(message.guild.members.me);
    if (!permissions?.has([PermissionFlagsBits.Connect, PermissionFlagsBits.Speak])) return message.reply('❌ بۆت پێویستی بە Connect و Speak هەیە.');
    await message.channel.sendTyping();
    try {
      await player.play(voiceChannel, parsedUrl ? query : `scsearch:${query}`, {
        nodeOptions: { metadata: { channel: message.channel }, volume: 70, leaveOnEmpty: true, leaveOnEmptyCooldown: 30_000, leaveOnEnd: false, leaveOnStop: true },
      });
      return message.reply(`🎶 داواکارییا موزیکێ هاتە ناردن: **${query.slice(0, 180)}**`);
    } catch (error) {
      return message.reply(`❌ موزیک نەهاتە پەخشکرن. هۆکار: ${String(error.message || error).slice(0, 240)}\nدڵنیابە bot ل ڤۆیسێدا Connect/Speak هەیە و extractor ـێ SoundCloud ل startup باربوویە.`);
    }
  }
  return player.context.provide({ guild: message.guild }, async () => {
    const queue = useQueue();
    if (!queue?.currentTrack) return message.reply('🎵 ل ڤێ سێرڤەرێ موزیک ناهێتە پەخشکرن.');
    if (['pause', 'resume'].includes(command)) {
      await queue.node.setPaused(command === 'pause');
      return message.reply(command === 'pause' ? '⏸️ موزیک هاتە وەستاندن.' : '▶️ موزیک بەردەوام بوو.');
    }
    if (command === 'skip') { await queue.node.skip(); return message.reply('⏭️ گۆرانی هاتە تێپەڕاندن.'); }
    if (command === 'stop' || command === 'leave') { await queue.delete(); return message.reply(command === 'stop' ? '⏹️ موزیک و ڕیز هاتنە وەستاندن.' : '👋 بۆت ژ کەناڵا دەنگی دەرکەفت.'); }
    if (command === 'nowplaying') return message.reply(`🎧 ئێستا: **${queue.currentTrack.title}**\n${queue.currentTrack.url || ''}`);
    if (command === 'queue') {
      const lines = queue.tracks.toArray().slice(0, 10).map((track, i) => `**${i + 1}.** ${track.title} • ${track.duration}`);
      return message.reply(`🎵 **ئێستا:** ${queue.currentTrack.title}\n${lines.join('\n') || 'ڕیزا پاشتر بەتاڵە.'}`);
    }
    if (command === 'volume') {
      const amount = Number(args[0]);
      if (!Number.isInteger(amount) || amount < 1 || amount > 100) return message.reply('بەکارهێنان: `krd volume 1-100`');
      await queue.node.setVolume(amount);
      return message.reply(`🔊 دەنگ هاتە ڕێکخستن ل **${amount}%**.`);
    }
    return false;
  });
}

export async function handlePrefixMessage(message, player) {
  if (!message.guild || message.author.bot) return false;
  const match = message.content.trim().match(/^krd(?:\s+([\w-]+))?(?:\s+([\s\S]*))?$/i);
  if (!match) return false;
  const command = norm(match[1] || 'help');
  const rawArgs = (match[2] || '').trim();
  const args = rawArgs.split(/\s+/).filter(Boolean);
  if (['help', 'h', '?'].includes(command)) {
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('📘 KRD.DEV • فەرمانێن ئەندامان')
      .setDescription('هەمی ئەڤ فەرمانە ب prefix `krd` کار دکەن؛ slash پێدڤی نینە. فەرمانێن moderator ل ڤێ لیستێ نینن.')
      .addFields(PUBLIC_HELP.map(([name, description]) => ({ name: `\`krd ${name}\``, value: description, inline: false })))
      .setFooter({ text: 'KRD.DEV • Public member commands' });
    return message.reply({ embeds: [embed], allowedMentions: { repliedUser: false } });
  }
  const musicNames = ['play','p','pause','resume','skip','stop','queue','nowplaying','volume','leave'];
  if (musicNames.includes(command)) return runMusicPrefix(message, player, command, args);
  if (command === 'cv') return createCv(message);
  if (command === 'profile') {
    const target = message.mentions.users.first() || message.author;
    const profile = await getMemberProfile(message.guild.id, target.id);
    const economy = await getEconomy(message.guild.id, target.id);
    if (!profile) return message.reply(target.id === message.author.id ? 'CV ـا تە هێشتا نینە؛ `krd cv` بنڤیسە.' : 'ئەم ئەندامە CV ـەکا تۆمارکری نینە.');
    const embed = buildCvEmbed(target, profile).addFields({ name: '🪙 KRD Coins', value: coinText(economy.coins), inline: true }, { name: '⭐ Level', value: String(Math.floor(Math.sqrt(Number(economy.xp) / 100))), inline: true });
    return message.reply({ embeds: [embed], allowedMentions: { repliedUser: false } });
  }
  if (command === 'balance') {
    const data = await getEconomy(message.guild.id, message.author.id);
    return message.reply(`💰 ${message.author} باڵانسا تە: **${coinText(data.coins)}**`);
  }
  if (command === 'daily' || command === 'work') {
    const daily = command === 'daily';
    const amount = daily ? DAILY_COINS : WORK_COINS[Math.floor(Math.random() * WORK_COINS.length)];
    const result = await claimReward(message.guild.id, message.author.id, command, amount, daily ? 20 * 60 * 60_000 : 2 * 60 * 60_000);
    if (!result.claimed) return message.reply(`⏳ پێشتر وەرگرتییە. دووبارە پشتی **${humanDuration(result.remainingMs)}** هەوڵ بدە.`);
    return message.reply(`${daily ? '🌞' : '🛠️'} **+${amount} KRD** وەرگرتی. باڵانس: **${coinText(result.coins)}**`);
  }
  if (command === 'pay') {
    const target = message.mentions.users.first();
    const amount = Number(args.find(value => /^\d+$/.test(value)));
    if (!target || !Number.isSafeInteger(amount) || amount < 1 || amount > 1_000_000) return message.reply('بەکارهێنان: `krd pay @member 100`');
    if (target.bot || target.id === message.author.id) return message.reply('نەشێی KRD بۆ بۆت یان بۆ خۆت بنێری.');
    const result = await transferCoins(message.guild.id, message.author.id, target.id, amount);
    if (!result.transferred) return message.reply('💸 باڵانسا تە بۆ ئەڤ گواستنەوەیێ نەبەسە.');
    return message.reply(`💸 **${coinText(amount)}** بۆ ${target} هاتە ناردن. باڵانسا تە: **${coinText(result.senderCoins)}**`);
  }
  if (command === 'leaderboard') {
    const rows = await getLeaderboard(message.guild.id, 10);
    if (!rows.length) return message.reply('هێشتا چالاکییەک تۆمار نەبوویە.');
    const lines = await Promise.all(rows.map(async (row, index) => {
      const user = await message.client.users.fetch(row.user_id).catch(() => null);
      return `**${index + 1}.** ${user?.username || 'Member'} — **${coinText(row.coins)}** • ${Math.floor(Math.sqrt(Number(row.xp) / 100))} Level`;
    }));
    return message.reply({ embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('🏆 KRD Leaderboard').setDescription(lines.join('\n'))] });
  }
  if (['trivia','riddle','guess'].includes(command)) return runQuestionGame(message, command);
  if (['cf','coinflip'].includes(command)) return runCoinflip(message);
  if (command === 'dice') {
    const roll = Math.floor(Math.random() * 6) + 1;
    return message.reply(`🎲 ${['⚀','⚁','⚂','⚃','⚄','⚅'][roll - 1]} تاس هاتە **${roll}**. ${roll >= 5 ? '✨ ئەنجامێ باش!' : 'جارەکا دی هەوڵ بدە!'} ئەڤ یارییە بێ باخت و بێ wager ـە.`);
  }
  if (command === 'serverinfo') {
    const guild = message.guild;
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`🏠 ${guild.name}`).setThumbnail(guild.iconURL({ size: 256 }))
      .addFields({ name: 'ئەندام', value: String(guild.memberCount), inline: true }, { name: 'کەناڵ', value: String(guild.channels.cache.size), inline: true }, { name: 'ڕۆڵ', value: String(guild.roles.cache.size), inline: true });
    return message.reply({ embeds: [embed] });
  }
  if (command === 'userinfo') {
    const target = message.mentions.members.first() || message.member;
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`👤 ${target.user.username}`).setThumbnail(target.user.displayAvatarURL({ size: 256 }))
      .addFields({ name: 'Joined server', value: target.joinedAt ? `<t:${Math.floor(target.joinedAt.getTime() / 1000)}:R>` : '—', inline: true }, { name: 'Account created', value: `<t:${Math.floor(target.user.createdAt.getTime() / 1000)}:R>`, inline: true });
    return message.reply({ embeds: [embed] });
  }
  if (command === 'poll') {
    const parts = rawArgs.split('|').map(v => v.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 6) return message.reply('بەکارهێنان: `krd poll پرسیار | هەڵبژاردن 1 | هەڵبژاردن 2 | ...` (2 تا 5 هەڵبژاردن).');
    const [question, ...options] = parts;
    const emojis = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣'];
    const embed = new EmbedBuilder().setColor(0x1ABC9C).setTitle('📊 KRD Poll').setDescription(`**${question}**\n\n${options.map((option, i) => `${emojis[i]} ${option}`).join('\n')}`).setFooter({ text: `Poll by ${message.author.username}` });
    const poll = await message.channel.send({ embeds: [embed] });
    for (let i = 0; i < options.length; i++) await poll.react(emojis[i]);
    return;
  }
  if (command === 'suggest') {
    if (!rawArgs) return message.reply('بەکارهێنان: `krd suggest پێشنیارا تە`');
    const embed = new EmbedBuilder().setColor(0x1ABC9C).setTitle('💡 KRD Community Suggestion').setDescription(rawArgs.slice(0, 1200)).setFooter({ text: `By ${message.author.username}` }).setTimestamp();
    const sent = await message.channel.send({ embeds: [embed] });
    await sent.react('👍'); await sent.react('👎');
    return;
  }
  return message.reply('❔ ئەڤ فەرمانە نەناسراوە. `krd help` بنڤیسە بۆ لیستا فەرمانان.');
}
