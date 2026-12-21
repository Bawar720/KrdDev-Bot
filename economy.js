import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { addXp, claimReward, getEconomy, getLeaderboard, grantCoins } from '../database.js';
import { humanDuration } from '../utils/time.js';

const DAILY_COINS = 100;
const WORK_COINS = [20, 45, 60, 75];
const QUESTIONS = [
  { q: 'Which language adds interactivity to most websites?', a: ['HTML', 'JavaScript', 'CSS'], correct: 1 },
  { q: 'Which tag is used for the largest default HTML heading?', a: ['<h1>', '<head>', '<title>'], correct: 0 },
  { q: 'What does CSS mainly control?', a: ['Database storage', 'Page styling', 'Server hosting'], correct: 1 },
  { q: 'Which Git command downloads a repository?', a: ['git push', 'git clone', 'git merge'], correct: 1 },
  { q: 'What does API commonly stand for?', a: ['Application Programming Interface', 'Applied Program Install', 'Automatic Page Index'], correct: 0 },
];

export async function runEconomy(interaction) {
  const name = interaction.commandName;
  if (!['daily', 'work', 'profile', 'leaderboard', 'trivia'].includes(name)) return false;
  const guildId = interaction.guildId;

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
      return `**${index + 1}.** ${user?.username ?? `Member ${row.user_id}`} — Level ${Math.floor(Math.sqrt(Number(row.xp) / 100))} • ${row.xp} XP`;
    }));
    return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('🏆 Server XP Leaderboard').setDescription(lines.join('\n'))] });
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
    const embed = new EmbedBuilder().setColor(0x1ABC9C).setTitle('🧠 KRD Quick Trivia').setDescription(item.q).setFooter({ text: 'Correct answers earn 25 coins. No coins are required to play.' });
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
