import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { addXp, claimReward, getEconomy, getLeaderboard, grantCoins, transferCoins } from '../database.js';
import { humanDuration } from '../utils/time.js';

const DAILY_COINS = 100;
const WORK_COINS = [20, 45, 60, 75];
const QUESTIONS = [
  { q: 'کام زمان بۆ زیادکردنی کارلێک لە وێبسایت بەکاردێت؟', a: ['HTML', 'JavaScript', 'CSS'], correct: 1 },
  { q: 'کام تاگی HTML سەرەوەترین سەردێڕ دروست دەکات؟', a: ['<h1>', '<head>', '<title>'], correct: 0 },
  { q: 'CSS زیاتر بۆ چی بەکاردێت؟', a: ['هەڵگرتنی داتا', 'جوانکاری و دیزاین', 'هۆستکردنی سێرڤەر'], correct: 1 },
  { q: 'کام فەرمانی Git پرۆژەکە دابەزێنێت؟', a: ['git push', 'git clone', 'git merge'], correct: 1 },
  { q: 'API چییە؟', a: ['ڕێکخەری پەیوەندی نێوان بەرنامەکان', 'زمانی دیزاین', 'جۆری داتابەیس'], correct: 0 },
];

export async function runEconomy(interaction) {
  const name = interaction.commandName;
  if (!['daily', 'work', 'profile', 'leaderboard', 'trivia', 'balance', 'pay', 'riddle', 'dice', 'guess', 'coinflip'].includes(name)) return false;
  const guildId = interaction.guildId;

  if (name === 'balance') {
    const data = await getEconomy(guildId, interaction.user.id);
    return interaction.reply({ content: `🪙 باڵانسی تۆ: **${data.coins} KRD Coins**`, ephemeral: true });
  }

  if (name === 'pay') {
    const target = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);
    if (target.bot || target.id === interaction.user.id) return interaction.reply({ content: 'ناتوانیت کۆین بنێریت بۆ خۆت یان بۆ بۆت.', ephemeral: true });
    const result = await transferCoins(guildId, interaction.user.id, target.id, amount);
    if (!result.transferred) return interaction.reply({ content: 'کۆینی پێویستت نییە بۆ ئەم گواستنەوەیە.', ephemeral: true });
    return interaction.reply({ content: `✅ **${amount}** کۆینت نارد بۆ ${target}.
باڵانسی نوێی تۆ: **${result.senderBalance}**`, allowedMentions: { users: [target.id] } });
  }

  if (name === 'guess') {
    const chosen = interaction.options.getInteger('number', true);
    const secret = 1 + Math.floor(Math.random() * 6);
    if (chosen === secret) {
      const coins = await grantCoins(guildId, interaction.user.id, 20);
      return interaction.reply(`🎉 ژمارەکە **${secret}** بوو! ٢٠ کۆینت بردەوە. باڵانس: **${coins}**`);
    }
    return interaction.reply(`نەخێر! ژمارەی نهێنی **${secret}** بوو. جارێکی تر هەوڵ بدە.`);
  }

  if (name === 'coinflip') {
    const result = Math.random() < 0.5 ? 'سەر' : 'پشت';
    return interaction.reply(`🪙 ئەنجامی فڕێدانی پارە: **${result}**`);
  }

  if (name === 'dice') {
    const roll = 1 + Math.floor(Math.random() * 6);
    return interaction.reply(`🎲 تاسەکەت: **${roll}**`);
  }

  if (name === 'riddle') {
    const riddles = [
      { q: 'ئەوە چییە کە کلیلی هەیە، بەڵام دەرگا ناکاتەوە؟', a: 'کیبۆرد' },
      { q: 'ئەوە چییە کە هەرچی لێی وەردەگریت گەورەتر دەبێت؟', a: 'چاڵ' },
      { q: 'ئەوە چییە کە دەڕوات بەڵام پێی نییە؟', a: 'کات' },
    ];
    const item = riddles[Math.floor(Math.random() * riddles.length)];
    return interaction.reply({ content: `🧩 **مەتەل:** ${item.q}
وەڵام: ||${item.a}||

ئەم مەتەلە بۆ خۆشییە؛ کۆین لەبەر وەڵامدانەوە زیاد ناکرێت.`, ephemeral: true });
  }

  if (name === 'daily' || name === 'work') {
    const isDaily = name === 'daily';
    const amount = isDaily ? DAILY_COINS : WORK_COINS[Math.floor(Math.random() * WORK_COINS.length)];
    const reward = await claimReward(guildId, interaction.user.id, name, amount, isDaily ? 20 * 60 * 60_000 : 2 * 60 * 60_000);
    if (!reward.claimed) return interaction.reply({ content: `You already claimed this. Try again in **${humanDuration(reward.remainingMs)}**.`, ephemeral: true });
    return interaction.reply({ content: `${isDaily ? '🌞 Daily reward' : '🛠️ Work completed'}: you earned **${amount} KRD coins**. Your balance is **${reward.coins}**.`, ephemeral: true });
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
    if (!rows.length) return interaction.reply('No activity has been recorded yet.');
    const lines = await Promise.all(rows.map(async (row, index) => {
      const user = await interaction.client.users.fetch(row.user_id).catch(() => null);
      return `**${index + 1}.** ${user?.username ?? `Member ${row.user_id}`} — 🪙 ${row.coins} Coins • Level ${Math.floor(Math.sqrt(Number(row.xp) / 100))} • ${row.xp} XP`;
    }));
    return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('🏆 پێشەنگی کۆین و ئاست').setDescription(lines.join('\n'))] });
  }

  if (name === 'trivia') {
    const item = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
    const row = new ActionRowBuilder();
    item.a.forEach((answer, index) => row.addComponents(
      new ButtonBuilder()
        .setCustomId(`trivia:${interaction.user.id}:${item.correct}:${index}`)
        .setLabel(answer)
        .setStyle(ButtonStyle.Secondary),
    ));
    const embed = new EmbedBuilder().setColor(0x1ABC9C).setTitle('🧠 پرسیاری زانیاری KRD').setDescription(item.q).setFooter({ text: 'وەڵامی ڕاست ٢٥ کۆین دەباتەوە.' });
    return interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
  }
  return false;
}

export async function handleTriviaButton(interaction) {
  const parts = interaction.customId.split(':');
  if (parts[0] !== 'trivia') return false;
  const [, ownerId, correctRaw, chosenRaw] = parts;
  if (interaction.user.id !== ownerId) {
    await interaction.reply({ content: 'This trivia question belongs to another member.', ephemeral: true });
    return true;
  }
  const correct = Number(correctRaw);
  const chosen = Number(chosenRaw);
  const won = chosen === correct;
  if (won) await grantCoins(interaction.guildId, interaction.user.id, 25);
  const embed = EmbedBuilder.from(interaction.message.embeds[0])
    .setColor(won ? 0x2ECC71 : 0xE74C3C)
    .setFooter({ text: won ? 'Correct! 25 KRD coins added.' : 'Not quite. Try another question later.' });
  const rows = interaction.message.components.map(row => ActionRowBuilder.from(row).setComponents(
    row.components.map(component => ButtonBuilder.from(component).setDisabled(true)),
  ));
  await interaction.update({ embeds: [embed], components: rows });
  return true;
}

export async function awardMessageXp(guildId, userId) {
  return addXp(guildId, userId, 8 + Math.floor(Math.random() * 8));
}
