import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { addXp, claimReward, getEconomy, getLeaderboard, grantCoins, transferCoins } from '../database.js';
import { humanDuration } from '../utils/time.js';

const DAILY_COINS = 100;
const WORK_COINS = [20, 45, 60, 75];
const QUESTIONS = [
  { q: 'کام زمانێ بۆ زیادکرنا کارلێکرنێ ل زۆربەیا ماڵپەڕان دهێتە بکارئینان؟', a: ['HTML', 'JavaScript', 'CSS'], correct: 1 },
  { q: 'کام تاگ ل HTML سەرەکیترین سەردێڕە؟', a: ['<h1>', '<head>', '<title>'], correct: 0 },
  { q: 'CSS بۆ چی دهێتە بکارئینان؟', a: ['پاراستنا داتابەیسێ', 'جوانکرنا ڕووکارێ', 'هۆستکرنا سێرڤەرێ'], correct: 1 },
  { q: 'کام فەرمانا Git پڕۆژەیەکێ دابەزینیت؟', a: ['git push', 'git clone', 'git merge'], correct: 1 },
  { q: 'API کورکراوەیا چییە؟', a: ['Application Programming Interface', 'Applied Program Install', 'Automatic Page Index'], correct: 0 },
  { q: 'کام زمان بۆ دیزاینا ڕووکارێ ماڵپەڕێ دهێتە بکارئینان؟', a: ['CSS', 'SQL', 'Bash'], correct: 0 },
  { q: 'کام tag ل HTML لینک دروست دکەت؟', a: ['<img>', '<a>', '<p>'], correct: 1 },
  { q: 'کام فەرمانا JavaScript دەقەکێ د console دا نیشان ددەت؟', a: ['console.log()', 'print.page()', 'show.text()'], correct: 0 },
  { q: 'Git بۆ چی دهێتە بکارئینان؟', a: ['گۆڕینا وێنە', 'بەڕێڤەبرنا وەشانێن کۆدێ', 'دروستکرنا داتابەیس'], correct: 1 },
  { q: 'HTML کورکراوەیا چییە؟', a: ['HyperText Markup Language', 'HighText Machine Language', 'Home Tool Markup Link'], correct: 0 },
];
const RIDDLES = [
  { q: 'چییە هەرچەندە ژێ ببڕی، درێژتر دبیت؟', a: ['ڕێگا', 'قەڵەم', 'کتێب'], correct: 0 },
  { q: 'چییە ددان هەنە، لێ نان ناخۆت؟', a: ['شانە', 'شیر', 'کلیل'], correct: 0 },
  { q: 'چییە هەر دچیت، لێ ناگەڕێتەڤە؟', a: ['کات', 'باران', 'با'], correct: 0 },
  { q: 'چییە چاڤ هەنە، لێ نابینیت؟', a: ['دەرزی', 'مروڤ', 'پشیلە'], correct: 0 },
  { q: 'چییە بێ زمان قسە دکەت؟', a: ['کتێب', 'بەرد', 'پەنجەرە'], correct: 0 },
  { q: 'چییە هەرچەندە پڕتر بیت، سوک‌تر دبی؟', a: ['بالۆن', 'سنگ', 'دار'], correct: 0 },
];

function shuffledIndices(length) {
  return Array.from({ length }, (_, i) => i).sort(() => Math.random() - 0.5);
}
function gameButtons(kind, ownerId, correct, answers, reward, penalty) {
  const row = new ActionRowBuilder();
  answers.forEach((answer, index) => row.addComponents(
    new ButtonBuilder().setCustomId(`game:${kind}:${ownerId}:${correct}:${reward}:${penalty}:${index}`)
      .setLabel(String(answer).slice(0, 80)).setStyle(ButtonStyle.Secondary),
  ));
  return row;
}
function gameEmbed(title, question, reward) {
  return new EmbedBuilder().setColor(0x1ABC9C).setTitle(title).setDescription(question)
    .setFooter({ text: `وەڵاما ڕاست: +${reward} KRD • وەڵاما خەلەت: بێ باخت` });
}

export async function runEconomy(interaction) {
  const name = interaction.commandName;
  if (!['daily', 'work', 'profile', 'leaderboard', 'trivia', 'balance', 'pay', 'riddle', 'dice', 'guess', 'coinflip'].includes(name)) return false;
  const guildId = interaction.guildId;

  if (name === 'daily' || name === 'work') {
    const isDaily = name === 'daily';
    const amount = isDaily ? DAILY_COINS : WORK_COINS[Math.floor(Math.random() * WORK_COINS.length)];
    const reward = await claimReward(guildId, interaction.user.id, name, amount, isDaily ? 20 * 60 * 60_000 : 2 * 60 * 60_000);
    if (!reward.claimed) return interaction.reply({ content: `پێشتر وەرگرتییە. دووبارە هەوڵ بدە پشتی **${humanDuration(reward.remainingMs)}**.` });
    return interaction.reply({ content: `${isDaily ? '🌞 پارێن ڕۆژانە' : '🛠️ کرێیا کارێ'}: **${amount} KRD** وەرگرتن. باڵانسا تە: **${reward.coins} KRD**.` });
  }
  if (name === 'balance') {
    const data = await getEconomy(guildId, interaction.user.id);
    return interaction.reply({ content: `💰 باڵانسا ${interaction.user}: **${data.coins} KRD**` });
  }
  if (name === 'pay') {
    const recipient = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);
    if (recipient.bot || recipient.id === interaction.user.id) return interaction.reply({ content: 'نەشێی پارە بۆ بۆت یان بۆ خۆت بنێری.', ephemeral: true });
    const result = await transferCoins(guildId, interaction.user.id, recipient.id, amount);
    if (!result.transferred) return interaction.reply({ content: 'پارێن تە بۆ ئەڤ گواستنەوەیێ نەبەسن.', ephemeral: true });
    return interaction.reply({ content: `💸 **${amount} KRD** ژ ${interaction.user} بۆ ${recipient} هاتنە ناردن. باڵانسا تە: **${result.senderCoins} KRD**.`, allowedMentions: { users: [recipient.id] } });
  }
  if (name === 'profile') {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const data = await getEconomy(guildId, user.id);
    const xp = Number(data.xp), level = Math.floor(Math.sqrt(xp / 100));
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`${user.username} — KRD Profile`).setThumbnail(user.displayAvatarURL({ size: 256 }))
      .addFields({ name: 'KRD Coins', value: `${data.coins}`, inline: true }, { name: 'Level', value: `${level}`, inline: true }, { name: 'Total XP', value: `${xp}`, inline: true });
    return interaction.reply({ embeds: [embed] });
  }
  if (name === 'leaderboard') {
    const rows = await getLeaderboard(guildId, 10);
    if (!rows.length) return interaction.reply('هێشتا چالاکییەک تۆمار نەبوویە.');
    const lines = await Promise.all(rows.map(async (row, index) => {
      const user = await interaction.client.users.fetch(row.user_id).catch(() => null);
      return `**${index + 1}.** ${user?.username ?? 'Member'} — **${row.coins} KRD** • Level ${Math.floor(Math.sqrt(Number(row.xp) / 100))} • ${row.xp} XP`;
    }));
    return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('🏆 پێشەنگێن KRD').setDescription(lines.join('\n'))] });
  }
  if (name === 'trivia') {
    const item = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
    const order = shuffledIndices(item.a.length), answers = order.map(i => item.a[i]), correct = order.indexOf(item.correct);
    return interaction.reply({ embeds: [gameEmbed('🧠 پرسیارا زانیاریێ', item.q, 25)], components: [gameButtons('trivia', interaction.user.id, correct, answers, 25, 0)] });
  }
  if (name === 'riddle') {
    const item = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
    const order = shuffledIndices(item.a.length), answers = order.map(i => item.a[i]), correct = order.indexOf(item.correct);
    return interaction.reply({ embeds: [gameEmbed('🧩 مەتەڵ', item.q, 20)], components: [gameButtons('riddle', interaction.user.id, correct, answers, 20, 0)] });
  }
  if (name === 'guess') {
    const answer = Math.floor(Math.random() * 5);
    const choices = shuffledIndices(5).map(n => String(n + 1));
    return interaction.reply({ embeds: [gameEmbed('🎯 Guess • ژمارەیا نهێنی', 'ژمارەکا نهێنی ل ناڤبەرا ١ و ٥ هەلبژێرە.', 15)], components: [gameButtons('guess', interaction.user.id, choices.indexOf(String(answer + 1)), choices, 15, 0)] });
  }
  if (name === 'coinflip') {
    const chosen = interaction.options.getString('side', true);
    const answer = Math.random() < 0.5 ? 'شیر' : 'تاسەر';
    const win = chosen === answer;
    return interaction.reply({ content: `🪙 هاتە ${answer === 'شیر' ? '🦁 **شێر**' : '✍️ **تاسەر**'}؛ هەلبژاردنا تە ${win ? 'هەمان بوو' : 'جیاواز بوو'}. ئەڤ یارییە تەنها بۆ خۆشییە و پارەی تێدا نادۆڕێیت.` });
  }
  if (name === 'dice') {
    const roll = 1 + Math.floor(Math.random() * 6);
    const result = roll >= 5 ? 'ئەنجامێ باش!' : 'جارەکا دی هەوڵ بدە!';
    return interaction.reply({ content: `🎲 تاس هاتە **${roll}** ${roll >= 5 ? '✨' : '🎲'} • ${result} (یارییا خۆشی، بێ باخت و بێ wager).` });
  }
  return false;
}

export async function handleGameButton(interaction) {
  const parts = interaction.customId.split(':');
  if (parts[0] !== 'game') return false;
  const [, kind, ownerId, correctRaw, rewardRaw, penaltyRaw, chosenRaw] = parts;
  if (interaction.user.id !== ownerId) {
    await interaction.reply({ content: 'ئەڤ یارییە بۆ ئەندامەکێ دییە؛ یارییا خۆ دەستپێبکە.', ephemeral: true });
    return true;
  }
  const won = Number(chosenRaw) === Number(correctRaw);
  const reward = Number(rewardRaw), penalty = Number(penaltyRaw);
  const balance = won ? await grantCoins(interaction.guildId, interaction.user.id, reward) : (await getEconomy(interaction.guildId, interaction.user.id)).coins;
  const oldEmbed = interaction.message.embeds[0];
  const embed = EmbedBuilder.from(oldEmbed).setColor(won ? 0x2ECC71 : 0xE74C3C)
    .setFooter({ text: `${won ? `ڕاستە! +${reward}` : 'خەلەتە؛ پارەت لێ کەم نەبوو'} KRD • باڵانس: ${balance} KRD` });
  const rows = interaction.message.components.map(row => ActionRowBuilder.from(row).setComponents(row.components.map(component => ButtonBuilder.from(component).setDisabled(true))));
  await interaction.update({ embeds: [embed], components: rows });
  return true;
}

export async function awardMessageXp(guildId, userId) {
  return addXp(guildId, userId, 8 + Math.floor(Math.random() * 8));
}
