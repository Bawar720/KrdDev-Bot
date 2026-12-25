import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import {
  claimReward, getEconomy, getLeaderboard, grantCoins, transferCoins,
  debitBetCoins, saveMemberProfile, getMemberProfile,
} from '../database.js';
import { humanDuration } from '../utils/time.js';
import { useQueue } from 'discord-player';

const DAILY_COINS = 100;
const WORK_COINS = [20, 35, 45, 60, 75];
const MIN_BET = 10;
const MAX_BET = 1_000_000;

const QUESTIONS = [
  { q: 'کام زمان ل زۆربەیا ماڵپەڕان کارلێکرنێ دروست دکەت؟', a: ['HTML', 'JavaScript', 'CSS'], c: 1 },
  { q: 'کام تاگ ل HTML سەردێڕێ مەزن نیشان ددەت؟', a: ['<h1>', '<head>', '<title>'], c: 0 },
  { q: 'CSS بۆ چی دهێتە بکارئینان؟', a: ['داتابەیس', 'دیزاینا ڕووکارێ', 'هۆستکرنا سێرڤەرێ'], c: 1 },
  { q: 'کام تاگ لینک دروست دکەت؟', a: ['<img>', '<a>', '<p>'], c: 1 },
  { q: 'کام فەرمان ل JavaScript دەقێک نیشان ددەت؟', a: ['console.log()', 'print.page()', 'show.text()'], c: 0 },
  { q: 'HTML کورکراوەیا چییە؟', a: ['HyperText Markup Language', 'HighText Machine Language', 'Home Tool Markup Link'], c: 0 },
  { q: 'Git بۆ چی دهێتە بکارئینان؟', a: ['گۆڕینا وێنە', 'بەڕێڤەبرنا وەشانێن کۆدێ', 'دروستکرنا وێبسایت'], c: 1 },
  { q: 'کام CSS property ڕەنگێ دەقێ دیاری دکەت؟', a: ['font-size', 'color', 'display'], c: 1 },
  { q: 'API چییە؟', a: ['Application Programming Interface', 'Automatic Program Internet', 'Applied Page Index'], c: 0 },
  { q: 'کام JavaScript keyword بۆ گۆڕاوێ نەگۆڕ دهێتە بکارئینان؟', a: ['let', 'const', 'var'], c: 1 },
  { q: 'کام tag وێنە ل HTML نیشان ددەت؟', a: ['<image>', '<picture>', '<img>'], c: 2 },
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
const HELP = [
  ['kd trivia / tr <amount>', 'پرسیارا زانستی ب باخت (بردن = x2)'],
  ['kd riddle / rd <amount>', 'مەتەل ب باخت (بردن = x2)'],
  ['kd guess / gs <amount>', 'ژمارەیا نهێنی ب باخت (بردن = x2)'],
  ['kd coinflip / cf <amount>', 'شێر یان تاسەر ب باخت (بردن = x2)'],
  ['kd dice / dc <amount>', 'تاسێ بخە ب باخت (4-5 = x2 • 6 = x3)'],
  ['kd math / mt <amount>', 'یارییا بیرکاری ب باخت (بردن = x2)'],
  ['kd word / wd <amount>', 'وشەیەکا تێکەڵا ڕێکبخە ب باخت (بردن = x2)'],
  ['kd leaderboard / ld', 'لیستا پێشەنگێن کۆین'],
  ['kd balance / bal', 'باڵانسا KRD'],
  ['kd profile / prf', 'پرۆفایلا یاریزان، کۆین و Level'],
  ['kd daily / work', 'وەرگرتنا پاداشتێ ڕۆژانە و کار'],
  ['kd pay @member <amount>', 'گواستنەوەی کۆین بۆ ئەندامەکێ دی'],
];
const norm = value => String(value ?? '').trim().toLowerCase();
const shuffled = values => [...values].sort(() => Math.random() - 0.5);
const coinText = value => `${Number(value).toLocaleString('en-US')} KRD`;
const clampText = (value, max = 1000) => String(value || '—').slice(0, max);

function parseBet(args) {
  const raw = args[0];
  if (!raw || !/^\d+$/.test(raw)) return null;
  const amount = Number(raw);
  if (!Number.isSafeInteger(amount) || amount < MIN_BET || amount > MAX_BET) return null;
  return amount;
}

async function startBetGame(message, args, usageCmd) {
  const bet = parseBet(args);
  if (!bet) {
    await message.reply(`❗ کۆژمێ باختێ بنڤیسە (ژ **${MIN_BET}** تا **${coinText(MAX_BET)}**). نموونە: \`kd ${usageCmd} 50\``);
    return null;
  }
  const debit = await debitBetCoins(message.guild.id, message.author.id, bet);
  if (!debit.ok) {
    await message.reply(`💸 پارێن تە بۆ باختا **${coinText(bet)}** نەبەسن. باڵانسا تە: **${coinText(debit.coins)}**`);
    return null;
  }
  return bet;
}

async function collectAnswer(message, prompt, { optional = false, max = 160 } = {}) {
  await message.channel.send(`${message.author} ${prompt}${optional ? '\n_(بۆ تێپەڕاندن بنڤیسە: skip)_ ' : ''}\n_(بۆ هەلوەشاندنەوە: cancel)_`);
  const result = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && !m.author.bot,
    max: 1, time: 90_000, errors: ['time'],
  }).catch(() => null);
  if (!result?.size) throw new Error('TIMEOUT');
  const value = result.first().content.trim();
  if (norm(value) === 'cancel') throw new Error('CANCEL');
  if (optional && norm(value) === 'skip') return '';
  if (!value || value.length > max) throw new Error('INVALID');
  return value;
}

async function createCv(message) {
  await message.reply('🪪 **KRD.DEV — CV Builder**\nCV ـەکەت بە پرسیاری یەک بە یەک دروست دەکەین. وەڵامەکانت دەتوانیت بە ئینگلیزی یان کوردی بنڤیسیت. تەنها زانیاریی گشتی بنێرە؛ ژمارەی تەلەفۆن، ناونیشانی ورد یان زانیاریی نهێنی مەنووسە.');
  const fields = {};
  try {
    fields.displayName = await collectAnswer(message, '**1/8 — Display name:** ناڤێ پیشاندان چییە؟', { max: 60 });
    fields.title = await collectAnswer(message, '**2/8 — Title:** سەردێڕێ CV چی بیت؟ (وەک Frontend Developer)', { max: 90 });
    fields.work = await collectAnswer(message, '**3/8 — Work:** کار یان پسپۆرییا تە چییە؟', { max: 120 });
    fields.device = await collectAnswer(message, '**4/8 — Device (optional):** کام ئامێر بکار دئینی؟', { optional: true, max: 100 });
    fields.spokenLanguages = await collectAnswer(message, '**5/8 — Spoken languages:** چ زمانان دزانی؟', { max: 120 });
    fields.programmingLanguages = await collectAnswer(message, '**6/8 — Programming:** چ زمانێن پرۆگرامسازی دزانی؟', { optional: true, max: 180 });
    fields.country = await collectAnswer(message, '**7/8 — Region (optional):** ناڤچە/وڵاتێ گشتی؟', { optional: true, max: 60 });
    fields.bio = await collectAnswer(message, '**8/8 — Bio (optional):** کورتە باسەکا خۆ بنڤیسە.', { optional: true, max: 500 });
  } catch (error) {
    if (error.message === 'TIMEOUT') return message.channel.send('⏰ کات تەواو بوو. بۆ دەستپێکرنا CV ـێ نوێ `krd cv` بنڤیسە.');
    if (error.message === 'CANCEL') return message.channel.send('✖️ دروستکرنا CV هاتە هەلوەشاندنەوە.');
    return message.channel.send('⚠️ وەڵامەک نەگونجا بوو یان زۆر درێژ بوو. تکایە `krd cv` دووبارە بکە.');
  }
  await saveMemberProfile(message.guild.id, message.author.id, fields);
  const embed = buildCvEmbed(message.author, { ...fields, display_name: fields.displayName, spoken_languages: fields.spokenLanguages, programming_languages: fields.programmingLanguages });
  return message.channel.send({ content: `✅ ${message.author}، CV ـەکەت بە سەرکەوتوویی دروست بوو! بۆ بینینی هەمیشەیی بنڤیسە: **krd profile**`, embeds: [embed], allowedMentions: { users: [message.author.id] } });
}

function buildCvEmbed(user, profile) {
  const embed = new EmbedBuilder().setColor(0x5865F2)
    .setTitle(clampText(profile.title || 'KRD.DEV Community Member', 256))
    .setAuthor({ name: clampText(profile.display_name || user.username, 256), iconURL: user.displayAvatarURL({ size: 256 }) })
    .setThumbnail(user.displayAvatarURL({ size: 512 }))
    .addFields(
      { name: '💼 Work / تخصص', value: clampText(profile.work, 120), inline: true },
      { name: '📱 Device', value: clampText(profile.device, 100), inline: true },
      { name: '🗣️ Spoken languages', value: clampText(profile.spoken_languages, 120), inline: false },
      { name: '💻 Programming languages', value: clampText(profile.programming_languages, 180), inline: false },
    );
  if (profile.country) embed.addFields({ name: '🌍 Region', value: clampText(profile.country, 60), inline: true });
  if (profile.bio) embed.addFields({ name: '📝 Bio', value: clampText(profile.bio, 500), inline: false });
  embed.setFooter({ text: 'KRD.DEV • Member CV' }).setTimestamp(profile.updated_at ? new Date(profile.updated_at) : new Date());
  return embed;
}

async function runQuestionGame(message, kind, args) {
  const bet = await startBetGame(message, args, kind === 'trivia' ? 'tr' : 'rd');
  if (!bet) return;

  const item = kind === 'trivia'
    ? QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]
    : RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
  const order = shuffled([0, 1, 2]);
  const answers = order.map(index => item.a[index]);
  const correct = order.indexOf(item.c);
  const title = kind === 'trivia' ? '🧠 KRD Trivia' : '🧩 KRD Riddle';

  await message.reply(
    `**${title}** • باخت: **${coinText(bet)}**\n${item.q}\n\n${answers.map((a, i) => `**${i + 1}.** ${a}`).join('\n')}\n\n${message.author}، وەڵامێ ژ 1 تا 3 بنڤیسە. ⏳ 30 چرکە`,
  );
  const collected = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && /^[1-3]$/.test(m.content.trim()),
    max: 1, time: 30_000, errors: ['time'],
  }).catch(() => null);

  if (!collected?.size) {
    return message.reply(`⏰ کات تەواو بوو؛ **${coinText(bet)}** باختا تە چوو.`);
  }
  if (Number(collected.first().content.trim()) - 1 === correct) {
    const payout = bet * 2;
    const balance = await grantCoins(message.guild.id, message.author.id, payout);
    return message.reply(`🎉 وەڵاما ڕاستە! **+${coinText(bet)}** قازانج کر (**${coinText(payout)}** هاتە دان). باڵانس: **${coinText(balance)}**`);
  }
  const current = await getEconomy(message.guild.id, message.author.id);
  return message.reply(`❌ خەلەت بوو! وەڵاما ڕاست: **${answers[correct]}**. **-${coinText(bet)}** ژ باڵانسا تە کەم بوو • باڵانس: **${coinText(current.coins)}**`);
}

async function runGuess(message, args) {
  const bet = await startBetGame(message, args, 'gs');
  if (!bet) return;

  const answer = Math.floor(Math.random() * 5) + 1;
  await message.reply(`🎯 **KRD Number Guess** • باخت: **${coinText(bet)}**\nژمارەکا نهێنی ژ **1 تا 5** هەلبژێرە و بنڤیسە. ${message.author} — 30 چرکە.`);
  const result = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && /^[1-5]$/.test(m.content.trim()),
    max: 1, time: 30_000, errors: ['time'],
  }).catch(() => null);

  if (!result?.size) return message.reply(`⏰ کات تەواو بوو؛ **${coinText(bet)}** چوو.`);
  if (Number(result.first().content) === answer) {
    const payout = bet * 2;
    const balance = await grantCoins(message.guild.id, message.author.id, payout);
    return message.reply(`🎯✨ دروستە! **+${coinText(bet)}** قازانج • باڵانس: **${coinText(balance)}**`);
  }
  const current = await getEconomy(message.guild.id, message.author.id);
  return message.reply(`❌ ژمارەیا ڕاست **${answer}** بوو. **-${coinText(bet)}** کەم بوو • باڵانس: **${coinText(current.coins)}**`);
}

async function runCoinflip(message, args) {
  const bet = await startBetGame(message, args, 'cf');
  if (!bet) return;

  await message.reply(`🪙 **KRD Coinflip** • باخت: **${coinText(bet)}**\n1️⃣ 🦁 شێر\n2️⃣ ✍️ تاسەر\n\n${message.author}، 1 یان 2 بنڤیسە. ⏳ 30 چرکە.`);
  const collected = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && ['1', '2'].includes(m.content.trim()),
    max: 1, time: 30_000, errors: ['time'],
  }).catch(() => null);

  if (!collected?.size) return message.reply(`⏰ کات تەواو بوو؛ **${coinText(bet)}** چوو.`);
  const result = Math.random() < 0.5 ? 1 : 2;
  const sideText = result === 1 ? '🦁 شێر' : '✍️ تاسەر';
  if (Number(collected.first().content) === result) {
    const payout = bet * 2;
    const balance = await grantCoins(message.guild.id, message.author.id, payout);
    return message.reply(`🪙 ${sideText} هات! 🎉 سەرکەفتی (**+${coinText(bet)}**) • باڵانس: **${coinText(balance)}**`);
  }
  const current = await getEconomy(message.guild.id, message.author.id);
  return message.reply(`🪙 ${sideText} هات! ❌ دۆڕاندی (**-${coinText(bet)}**) • باڵانس: **${coinText(current.coins)}**`);
}

async function runDice(message, args) {
  const bet = await startBetGame(message, args, 'dc');
  if (!bet) return;

  const roll = Math.floor(Math.random() * 6) + 1;
  const face = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][roll - 1];
  if (roll >= 4) {
    const mult = roll === 6 ? 3 : 2;
    const balance = await grantCoins(message.guild.id, message.author.id, bet * mult);
    return message.reply(`🎲 ${face} تاس هاتە **${roll}**! 🎉 سەرکەفتی (**x${mult}**) • باڵانس: **${coinText(balance)}**`);
  }
  const current = await getEconomy(message.guild.id, message.author.id);
  return message.reply(`🎲 ${face} تاس هاتە **${roll}**! ❌ دۆڕاندی (**-${coinText(bet)}**) • باڵانس: **${coinText(current.coins)}**`);
}

async function runMath(message, args) {
  const bet = await startBetGame(message, args, 'mt');
  if (!bet) return;

  const a = Math.floor(Math.random() * 12) + 3;
  const b = Math.floor(Math.random() * 12) + 2;
  const op = Math.random() < 0.5 ? '+' : '×';
  const answer = op === '+' ? a + b : a * b;

  await message.reply(`➗ **KRD Math Challenge** • باخت: **${coinText(bet)}**\n${message.author}، **${a} ${op} ${b} = ?** (30 چرکە)`);
  const result = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && /^\d{1,4}$/.test(m.content.trim()),
    max: 1, time: 30_000, errors: ['time'],
  }).catch(() => null);

  if (!result?.size) return message.reply(`⏰ کات تەواو بوو؛ **${coinText(bet)}** چوو.`);
  if (Number(result.first().content) === answer) {
    const payout = bet * 2;
    const balance = await grantCoins(message.guild.id, message.author.id, payout);
    return message.reply(`🧠 دروستە! **+${coinText(bet)}** قازانج • باڵانس: **${coinText(balance)}**`);
  }
  const current = await getEconomy(message.guild.id, message.author.id);
  return message.reply(`❌ وەڵاما ڕاست **${answer}** بوو. **-${coinText(bet)}** کەم بوو • باڵانس: **${coinText(current.coins)}**`);
}

async function runWordGame(message, args) {
  const bet = await startBetGame(message, args, 'wd');
  if (!bet) return;

  const words = ['JAVASCRIPT', 'FUNCTION', 'VARIABLE', 'DATABASE', 'BROWSER', 'DEVELOPER'];
  const word = words[Math.floor(Math.random() * words.length)];
  const mixed = shuffled([...word]).join('');

  await message.reply(`🔤 **KRD Word Scramble** • باخت: **${coinText(bet)}**\nوشەیا تێکەڵکراو ڕێکبخە: **${mixed}**\n${message.author} — 40 چرکە.`);
  const result = await message.channel.awaitMessages({
    filter: m => m.author.id === message.author.id && /^[a-zA-Z]{3,20}$/.test(m.content.trim()),
    max: 1, time: 40_000, errors: ['time'],
  }).catch(() => null);

  if (!result?.size) return message.reply(`⏰ کات تەواو بوو؛ **${coinText(bet)}** چوو.`);
  if (norm(result.first().content) === word.toLowerCase()) {
    const payout = bet * 2;
    const balance = await grantCoins(message.guild.id, message.author.id, payout);
    return message.reply(`🏆 دروستە! **+${coinText(bet)}** قازانج • باڵانس: **${coinText(balance)}**`);
  }
  const current = await getEconomy(message.guild.id, message.author.id);
  return message.reply(`❌ وشەیا ڕاست **${word}** بوو. **-${coinText(bet)}** کەم بوو • باڵانس: **${coinText(current.coins)}**`);
}

async function runMusicPrefix(message, player, command, args) {
  const voiceChannel = message.member?.voice?.channel;
  if (command === 'play' || command === 'p') {
    if (!voiceChannel) return message.reply('🎧 پێشتر بچۆ ناڤ کەناڵەکا دەنگی، پاشی `kr p <SoundCloud URL یان ناڤێ گۆرانی>` بنڤیسە.');
    const query = args.join(' ').trim();
    if (!query) return message.reply('❗ بەکارهێنان: `kr p <SoundCloud URL یان ناڤێ گۆرانی>`');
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
      await player.play(voiceChannel, parsedUrl ? query : `scsearch:${query}`, { nodeOptions: { metadata: { channel: message.channel }, volume: 70, leaveOnEmpty: true, leaveOnEmptyCooldown: 30_000, leaveOnEnd: false, leaveOnStop: true } });
      return message.reply(`🎶 داواکارییا موزیکێ هاتە ناردن: **${query.slice(0, 180)}**`);
    } catch (error) {
      return message.reply(`❌ موزیک نەهاتە پەخشکرن. هۆکار: ${String(error.message || error).slice(0, 220)}`);
    }
  }
  return player.context.provide({ guild: message.guild }, async () => {
    const queue = useQueue();
    if (!queue?.currentTrack) return message.reply('🎵 ل ڤێ سێرڤەرێ موزیک ناهێتە پەخشکرن.');
    if (command === 'pause') { await queue.node.setPaused(true); return message.reply('⏸️ موزیک هاتە وەستاندن.'); }
    if (command === 'resume' || command === 'rs') { await queue.node.setPaused(false); return message.reply('▶️ موزیک بەردەوام بوو.'); }
    if (command === 'skip') { await queue.node.skip(); return message.reply('⏭️ گۆرانی هاتە تێپەڕاندن.'); }
    if (command === 'stop' || command === 'leave') { await queue.delete(); return message.reply('⏹️ موزیک و ڕیز هاتنە وەستاندن.'); }
    if (command === 'nowplaying' || command === 'np') return message.reply(`🎧 **ئێستا لە پەخشکردندایە:** ${queue.currentTrack.title}\n${queue.currentTrack.url || ''}`);
    if (command === 'queue' || command === 'q') {
      const lines = queue.tracks.toArray().slice(0, 10).map((track, i) => `**${i + 1}.** ${track.title} • ${track.duration}`);
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎵 KRD Music Queue').setDescription(`**ئێستا:** ${queue.currentTrack.title}\n\n${lines.join('\n') || 'ڕیزا پاشتر بەتاڵە.'}`).setFooter({ text: 'KRD.DEV Music' });
      return message.reply({ embeds: [embed] });
    }
    if (command === 'volume' || command === 'vol') {
      const amount = Number(args[0]);
      if (!Number.isInteger(amount) || amount < 1 || amount > 100) return message.reply('بەکارهێنان: `kr vol 1-100`');
      await queue.node.setVolume(amount);
      return message.reply(`🔊 دەنگ هاتە ڕێکخستن ل **${amount}%**.`);
    }
    return false;
  });
}

async function showGameProfile(message, target = message.author) {
  const data = await getEconomy(message.guild.id, target.id);
  const rows = await getLeaderboard(message.guild.id, 1000);
  const rank = Math.max(1, rows.findIndex(row => row.user_id === target.id) + 1);
  const xp = Number(data.xp);
  const level = Math.floor(Math.sqrt(xp / 100));
  const nextLevelXp = (level + 1) ** 2 * 100;
  const embed = new EmbedBuilder().setColor(0xF1C40F).setTitle(`🎮 ${target.username} • Game Profile`)
    .setThumbnail(target.displayAvatarURL({ size: 512 }))
    .addFields(
      { name: '🪙 KRD Coins', value: `**${coinText(data.coins)}**`, inline: true },
      { name: '⭐ Level', value: `**${level}**`, inline: true },
      { name: '🏆 Server Rank', value: `**#${rank}**`, inline: true },
      { name: '✨ XP', value: `${xp.toLocaleString('en-US')} / ${nextLevelXp.toLocaleString('en-US')}`, inline: false },
    ).setFooter({ text: 'KRD.DEV • Game profile' });
  return message.reply({ embeds: [embed] });
}

async function showServerInfo(message) {
  const guild = message.guild;
  const owner = await guild.fetchOwner().catch(() => null);
  const channels = guild.channels.cache;
  const textCount = channels.filter(c => c.type === 0 || c.type === 5).size;
  const voiceCount = channels.filter(c => [2, 13].includes(c.type)).size;
  const categoryCount = channels.filter(c => c.type === 4).size;
  const roleCount = Math.max(0, guild.roles.cache.size - 1);
  const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`🏠 ${guild.name}`)
    .setThumbnail(guild.iconURL({ size: 512 }))
    .setDescription(guild.description || 'Welcome to the KRD.DEV community server.')
    .addFields(
      { name: '👑 Owner', value: owner ? `${owner.user}` : 'Unavailable', inline: true },
      { name: '👥 Members', value: `**${guild.memberCount.toLocaleString('en-US')}**`, inline: true },
      { name: '🚀 Boosts', value: `**${guild.premiumSubscriptionCount ?? 0}** • Level ${guild.premiumTier}`, inline: true },
      { name: '💬 Text channels', value: String(textCount), inline: true },
      { name: '🔊 Voice channels', value: String(voiceCount), inline: true },
      { name: '📁 Categories', value: String(categoryCount), inline: true },
      { name: '🎭 Roles', value: String(roleCount), inline: true },
      { name: '😀 Emojis', value: String(guild.emojis.cache.size), inline: true },
      { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>\n<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
      { name: '🆔 Server ID', value: `\`${guild.id}\``, inline: false },
    ).setFooter({ text: 'KRD.DEV • Server Overview' }).setTimestamp();
  if (guild.bannerURL()) embed.setImage(guild.bannerURL({ size: 1024 }));
  return message.reply({ embeds: [embed] });
}

export async function handlePrefixMessage(message, player) {
  if (!message.guild || message.author.bot) return false;
  const match = message.content.trim().match(/^(krd|kd|kr)(?:\s+([\w-]+))?(?:\s+([\s\S]*))?$/i);
  if (!match) return false;
  const prefix = norm(match[1]);
  const command = norm(match[2] || 'help');
  const rawArgs = (match[3] || '').trim();
  const args = rawArgs.split(/\s+/).filter(Boolean);

  if (prefix === 'kd') {
    const aliases = { tr: 'trivia', rd: 'riddle', gs: 'guess', cf: 'coinflip', dc: 'dice', ld: 'leaderboard', bal: 'balance', prf: 'profile', mt: 'math', wd: 'word' };
    const cmd = aliases[command] || command;
    if (['help', 'h'].includes(cmd)) {
      const embed = new EmbedBuilder().setColor(0xF1C40F).setTitle('🎮 KRD Games & Coins').setDescription('هەمی فەرمانێن یاری ب prefix **kd** و باخت (bet) کار دکەن. نموونە: `kd cf 50`').addFields(HELP.map(([name, desc]) => ({ name: `\` ${name} \``, value: desc, inline: false }))).setFooter({ text: 'KRD.DEV • Game Center' });
      return message.reply({ embeds: [embed] });
    }
    if (cmd === 'profile') return showGameProfile(message, message.mentions.users.first() || message.author);
    if (cmd === 'balance') { const data = await getEconomy(message.guild.id, message.author.id); return message.reply(`🪙 ${message.author} باڵانسا تە: **${coinText(data.coins)}**`); }
    if (cmd === 'pay') {
      const target = message.mentions.users.first(); const amount = Number(args.find(value => /^\d+$/.test(value)));
      if (!target || !Number.isSafeInteger(amount) || amount < 1 || amount > 1_000_000) return message.reply('بەکارهێنان: `kd pay @member 100`');
      if (target.bot || target.id === message.author.id) return message.reply('نەشێی کۆین بۆ بۆت یان بۆ خۆت بنێری.');
      const transfer = await transferCoins(message.guild.id, message.author.id, target.id, amount);
      if (!transfer.transferred) return message.reply('💸 باڵانسا تە بۆ ئەڤ گواستنەوەیێ نەبەسە.');
      return message.reply(`💸 **${coinText(amount)}** بۆ ${target} هاتە ناردن. باڵانسا تە: **${coinText(transfer.senderCoins)}**`);
    }
    if (cmd === 'leaderboard') {
      const rows = await getLeaderboard(message.guild.id, 10);
      if (!rows.length) return message.reply('هێشتا چالاکییەک تۆمار نەبوویە.');
      const lines = await Promise.all(rows.map(async (row, i) => { const user = await message.client.users.fetch(row.user_id).catch(() => null); return `**${i + 1}.** ${user?.username || 'Member'} — **${coinText(row.coins)}** • ${Math.floor(Math.sqrt(Number(row.xp) / 100))} Level`; }));
      return message.reply({ embeds: [new EmbedBuilder().setColor(0xF1C40F).setTitle('🏆 KRD Coins Leaderboard').setDescription(lines.join('\n')).setFooter({ text: 'KRD.DEV • Top 10 players' })] });
    }
    if (cmd === 'daily' || cmd === 'work') {
      const daily = cmd === 'daily'; const amount = daily ? DAILY_COINS : WORK_COINS[Math.floor(Math.random() * WORK_COINS.length)];
      const result = await claimReward(message.guild.id, message.author.id, cmd, amount, daily ? 20 * 60 * 60_000 : 2 * 60 * 60_000);
      if (!result.claimed) return message.reply(`⏳ پێشتر وەرگرتییە. دووبارە پشتی **${humanDuration(result.remainingMs)}** هەوڵ بدە.`);
      return message.reply(`🎁 **+${amount} KRD** وەرگرتی. باڵانس: **${coinText(result.coins)}**`);
    }
    if (cmd === 'trivia' || cmd === 'riddle') return runQuestionGame(message, cmd, args);
    if (cmd === 'guess') return runGuess(message, args);
    if (cmd === 'coinflip') return runCoinflip(message, args);
    if (cmd === 'dice') return runDice(message, args);
    if (cmd === 'math') return runMath(message, args);
    if (cmd === 'word') return runWordGame(message, args);
    return message.reply('❔ فەرمانا یاری نەناسراوە. `kd help` بنڤیسە.');
  }

  if (prefix === 'kr') {
    const aliases = { q: 'queue', np: 'nowplaying', vol: 'volume', rs: 'resume', ps: 'pause' };
    const cmd = aliases[command] || command;
    if (['help', 'h'].includes(cmd)) {
      const embed = new EmbedBuilder().setColor(0x1ABC9C)
        .setTitle('🎵 KRD Music Commands')
        .setDescription('هەمی فەرمانێن میوزیک ب prefix **kr** کار دکەن. پێش Play بچۆ ناڤ کەناڵەکا دەنگی.')
        .addFields(
          { name: '▶️ Play', value: '`kr play <song>` / `kr p <song>`', inline: false },
          { name: '📃 Queue', value: '`kr queue` / `kr q`', inline: true },
          { name: '🎧 Now Playing', value: '`kr nowplaying` / `kr np`', inline: true },
          { name: '⏸️ Pause', value: '`kr pause` / `kr ps`', inline: true },
          { name: '▶️ Resume', value: '`kr resume` / `kr rs`', inline: true },
          { name: '⏭️ Skip', value: '`kr skip`', inline: true },
          { name: '🔊 Volume', value: '`kr volume 70` / `kr vol 70`', inline: true },
          { name: '⏹️ Stop / Leave', value: '`kr stop` / `kr leave`', inline: true },
        )
        .setFooter({ text: 'KRD.DEV • Music Center' });
      return message.reply({ embeds: [embed] });
    }
    if (['play','p','pause','resume','skip','stop','queue','q','nowplaying','np','volume','vol','leave','rs','ps'].includes(command) || ['play','pause','resume','queue','nowplaying','volume'].includes(cmd)) return runMusicPrefix(message, player, cmd === 'p' ? 'play' : cmd, args);
    return message.reply('🎵 فەرمانا میوزیک نەناسراوە. `kr help` بۆ لیستا فەرمانان بنڤیسە.');
  }

  const aliases = { si: 'serverinfo', ui: 'userinfo', sugg: 'suggest', peshnyar: 'suggest', py: 'suggest', prf: 'profile' };
  const cmd = aliases[command] || command;
  if (['help','h'].includes(cmd)) {
    const embed = new EmbedBuilder().setColor(0x5865F2)
      .setTitle('📘 KRD.DEV Community Commands')
      .setDescription('هەمی فەرمانێن ئەڤ بەشێ ب prefix **krd** کار دکەن. بۆ یاری `kd help` و بۆ میوزیک `kr help` ببینە.')
      .addFields(
        { name: '🪪 CV Profile', value: '`krd cv` — دروستکرنا CV\n`krd profile` / `krd prf [@member]` — بینینا CV', inline: false },
        { name: '🏠 Server', value: '`krd serverinfo` / `krd si` — زانیاریی سێرڤەر', inline: false },
        { name: '👤 Member', value: '`krd userinfo` / `krd ui [@member]` — زانیاریی ئەندام', inline: false },
        { name: '💡 Community', value: '`krd suggest <text>` / `krd sugg` / `krd peshnyar` / `krd py` — پێشنیار\n`krd poll Q | A | B` — دروستکرنا ڕاپرسی', inline: false },
      )
      .setFooter({ text: 'KRD.DEV • Community Center' });
    return message.reply({ embeds: [embed] });
  }
  if (cmd === 'cv') return createCv(message);
  if (cmd === 'profile') {
    const target = message.mentions.users.first() || message.author;
    const profile = await getMemberProfile(message.guild.id, target.id);
    if (!profile) return message.reply(target.id === message.author.id ? 'CV ـا تە هێشتا دروست نەکراوە؛ `krd cv` بنڤیسە.' : 'ئەم ئەندامە CV ـەکا تۆمارکری نینە.');
    return message.reply({ embeds: [buildCvEmbed(target, profile)], allowedMentions: { repliedUser: false } });
  }
  if (cmd === 'serverinfo') return showServerInfo(message);
  if (cmd === 'userinfo') {
    const target = message.mentions.members.first() || message.member;
    const created = Math.floor(target.user.createdTimestamp / 1000);
    const joined = target.joinedTimestamp ? Math.floor(target.joinedTimestamp / 1000) : null;
    const roles = target.roles.cache.filter(role => role.id !== message.guild.id).sort((a,b) => b.position-a.position).map(role => role.toString()).slice(0, 12);
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`👤 ${target.user.username} • Member Card`).setThumbnail(target.user.displayAvatarURL({ size: 512 }))
      .addFields(
        { name: '🏷️ Display name', value: clampText(target.displayName, 100), inline: true },
        { name: '📅 Joined', value: joined ? `<t:${joined}:D>\n<t:${joined}:R>` : '—', inline: true },
        { name: '🗓️ Account created', value: `<t:${created}:D>\n<t:${created}:R>`, inline: true },
        { name: `🎭 Roles (${roles.length})`, value: roles.join(' ') || 'No roles', inline: false },
      ).setFooter({ text: `KRD.DEV • User ID: ${target.id}` });
    return message.reply({ embeds: [embed] });
  }
  if (cmd === 'poll') {
    const parts = rawArgs.split('|').map(v => v.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 6) return message.reply('بەکارهێنان: `krd poll پرسیار | هەڵبژاردن 1 | هەڵبژاردن 2` (2 تا 5 هەڵبژاردن).');
    const [question, ...options] = parts; const emojis = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣'];
    const poll = await message.channel.send({ embeds: [new EmbedBuilder().setColor(0x1ABC9C).setTitle('📊 KRD Poll').setDescription(`**${question}**\n\n${options.map((option, i) => `${emojis[i]} ${option}`).join('\n')}`).setFooter({ text: `Poll by ${message.author.username}` })] });
    for (let i = 0; i < options.length; i++) await poll.react(emojis[i]);
    return;
  }
  if (cmd === 'suggest') {
    if (!rawArgs) return message.reply('بەکارهێنان: `krd py پێشنیارا تە`');
    const embed = new EmbedBuilder().setColor(0x1ABC9C).setTitle('💡 KRD Community Suggestion').setDescription(rawArgs.slice(0, 1200)).setFooter({ text: `By ${message.author.username}` }).setTimestamp();
    const sent = await message.channel.send({ embeds: [embed] }); await sent.react('👍'); await sent.react('👎'); return;
  }
  return message.reply('❔ فەرمان نەناسراوە. `krd help` بۆ فەرمانێن KRD بنڤیسە.');
}
