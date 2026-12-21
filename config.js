import 'dotenv/config';

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in.`);
  return value;
}

export const config = {
  token: required('DISCORD_TOKEN'),
  clientId: required('CLIENT_ID'),
  guildId: required('GUILD_ID'),
  autoRoleId: process.env.AUTO_ROLE_ID?.trim() || null,
  welcomeChannelId: process.env.WELCOME_CHANNEL_ID?.trim() || null,
  logChannelId: process.env.LOG_CHANNEL_ID?.trim() || null,
  levelUpChannelId: process.env.LEVEL_UP_CHANNEL_ID?.trim() || null,
  ignoredLevelChannels: new Set(
    (process.env.LEVELING_IGNORED_CHANNEL_IDS || '')
      .split(',').map((id) => id.trim()).filter(Boolean),
  ),
};
