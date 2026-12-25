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
];
const RIDDLES = [
  { q: 'چییە هەرچەندە ژێ ببڕی، درێژتر دبیت؟', a: 'ڕێگا.' },
  { q: 'چییە ددان هەنە، لێ نان ناخۆت؟', a: 'شانە.' },
  { q: 'چییە هەر دچیت، لێ هەرگیز ناگەڕێتەڤە؟', a: 'کات.' },
];

export async function runEconomy(interaction) {
  const name = interaction.commandName;
  if (!['daily', 'work', 'profile', 'leaderboard', 'trivia', 'balance', 'pay', 'riddle', 'dice', 'guess', 'coinflip'].includes(name)) return false;
  const guildId = interaction.guildId;

  if (name === 'daily' || name === 'work') {
    const isDaily = name === 'daily';
    const amount = isDaily ? DAILY_COINS : WORK_COINS[Math.floor(Math.random() * WORK_COINS.length)];
    const reward = await claimReward(guildId, interaction.user.id, name, amount, isDaily ? 20 * 60 * 60_000 : 2 * 60 * 60_000);
    if (!reward.claimed) return interaction.reply({ content: `پێشتر وەرگرتییە. دووبارە هەوڵ بدە پشتی **${humanDuration(reward.remainingMs)}**.`, ephemeral: true });
    return interaction.reply({ content: `${isDaily ? '🌞 پارێن ڕۆژانە' : '🛠️ کرێیا کارێ'}: **${amount} KRD** وەرگرتن. باڵانسا تە: **${reward.coins}**.`, ephemeral: true });
  }

  if (name === 'balance') {
    const data = await getEconomy(guildId, interaction.user.id);
    return interaction.reply({ content: `💰 باڵانسا تە: **${data.coins} KRD**`, ephemeral: true });
  }

  if (name === 'pay') {
    const recipient = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);
    if (recipient.bot) return interaction.reply({ content: 'نەشێی پارە بۆ بۆت بنێری.', ephemeral: true });
    if (recipient.id === interaction.user.id) return interaction.reply({ content: 'نەشێی پارە بۆ خۆت بنێری.', ephemeral: true });
    const result = await transferCoins(guildId, interaction.user.id, recipient.id, amount);
    if (!result.transferred) return interaction.reply({ content: 'پارێن تە بۆ ئەڤ گواستنەوەیێ نەبەسن.', ephemeral: true });
    return interaction.reply({ content: `✅ **${amount} KRD** ژی ${interaction.user} بۆ ${recipient} هاتنە ناردن. باڵانسا تە: **${result.senderCoins} KRD**.`, allowedMentions: { users: [recipient.id] } });
  }

  if (name === 'profile') {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const data = await getEconomy(guildId, user.id);
    const xp = Number(data.xp);
    const level = Math.floor(Math.sqrt(xp / 100));
    const nextLevelXp = (level + 1) ** 2 * 100;
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(`${user.username} — KRD Profile`)
      .setThumbnail(user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: 'KRD Coins', value: `${data.coins}`, inline: true },
        { name: 'Level', value: `${level}`, inline: true },
        { name: 'Total XP', value: `${xp}`, inline: true },
        { name: 'Next level', value: `${Math.max(0, nextLevelXp - xp)} XP to go`, inline: false },
      );
    return interaction.reply({ embeds: [embed] });
  }

  if (name === 'leaderboard') {
    const rows = await getLeaderboard(guildId, 10);
    if (!rows.length) return interaction.reply('هێشتا چالاکییەک تۆمار نەبوویە.');
    const lines = await Promise.all(rows.map(async (row, index) => {
      const user = await interaction.client.users.fetch(row.user_id).catch(() => null);
      return `**${index + 1}.** ${user?.username ?? `Member ${row.user_id}`} — **${row.coins} KRD** • Level ${Math.floor(Math.sqrt(Number(row.xp) / 100))} • ${row.xp} XP`;
    }));
    return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('🏆 پێشەنگێن KRD — پارە و XP').setDescription(lines.join('\n'))] });
  }

  if (name === 'trivia') {
    const item = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
    const row = new ActionRowBuilder();
    item.a.forEach((answer, index) => row.addComponents(
      new ButtonBuilder().setCustomId(`trivia:${interaction.user.id}:${item.correct}:${index}`)
        .setLabel(answer).setStyle(ButtonStyle.Secondary),
    ));
    const embed = new EmbedBuilder().setColor(0x1ABC9C).setTitle('🧠 پرسیارا زانیاریێ')
      .setDescription(item.q).setFooter({ text: 'وەڵاما ڕاست = 25 KRD • بێ پارەدان' });
    return interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
  }

  if (name === 'riddle') {
    const item = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
    return interaction.reply({ content: `🧩 **مەتەڵ:** ${item.q}\nوەڵام: ||${item.a}||`, ephemeral: true });
  }

  if (name === 'dice') {
    const roll = 1 + Math.floor(Math.random() * 6);
    return interaction.reply(`🎲 تاسەکەت هاتە **${roll}**.`);
  }

  if (name === 'coinflip') {
    const side = Math.random() < 0.5 ? 'شێر' : 'نووسین';
    return interaction.reply(`🪙 پارەکە کەوتە **${side}**.`);
  }

  if (name === 'guess') {
    const guess = interaction.options.getInteger('number', true);
    const answer = 1 + Math.floor(Math.random() * 5);
    if (guess !== answer) return interaction.reply({ content: `ژمارەی ڕاست **${answer}** بوو. جارەکا دی هەوڵ بدە!`, ephemeral: true });
    const coins = await grantCoins(guildId, interaction.user.id, 15);
    return interaction.reply({ content: `🎉 ڕاستە! **15 KRD** وەرگرتی. باڵانسا تە: **${coins} KRD**.`, ephemeral: true });
  }
  return false;
}

export async function handleTriviaButton(interaction) {
  const parts = interaction.customId.split(':');
  if (parts[0] !== 'trivia') return false;
  const [, ownerId, correctRaw, chosenRaw] = parts;
  if (interaction.user.id !== ownerId) {
    await interaction.reply({ content: 'ئەڤ پرسیارە بۆ ئەندامەکێ دییە.', ephemeral: true });
    return true;
  }
  const correct = Number(correctRaw);
  const chosen = Number(chosenRaw);
  const won = chosen === correct;
  if (won) await grantCoins(interaction.guildId, interaction.user.id, 25);
  const embed = EmbedBuilder.from(interaction.message.embeds[0])
    .setColor(won ? 0x2ECC71 : 0xE74C3C)
    .setFooter({ text: won ? 'ڕاستە! 25 KRD زیادکرن.' : 'وەڵام نەبوو؛ جارەکا دی هەوڵ بدە.' });
  const rows = interaction.message.components.map(row => ActionRowBuilder.from(row).setComponents(
    row.components.map(component => ButtonBuilder.from(component).setDisabled(true)),
  ));
  await interaction.update({ embeds: [embed], components: rows });
  return true;
}

export async function awardMessageXp(guildId, userId) {
  return addXp(guildId, userId, 8 + Math.floor(Math.random() * 8));
}
