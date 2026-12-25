import pg from 'pg';
import { logger } from './utils/logger.js';

const { Pool } = pg;
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

const SETTING_COLUMNS = new Set([
  'log_channel_id',
  'vc_log_channel_id',
  'deleted_msg_log_channel_id',
  'invite_log_channel_id',
  'role_log_channel_id',
  'welcome_channel_id',
  'goodbye_channel_id',
  'autorole_id',
  'antispam_enabled',
  'antispam_limit',
  'antispam_window_ms',
]);

export async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS guild_settings (
      guild_id TEXT PRIMARY KEY,
      log_channel_id TEXT,
      vc_log_channel_id TEXT,
      deleted_msg_log_channel_id TEXT,
      invite_log_channel_id TEXT,
      role_log_channel_id TEXT,
      welcome_channel_id TEXT,
      goodbye_channel_id TEXT,
      autorole_id TEXT,
      antispam_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      antispam_limit INTEGER NOT NULL DEFAULT 6,
      antispam_window_ms INTEGER NOT NULL DEFAULT 7000,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE guild_settings ADD COLUMN IF NOT EXISTS vc_log_channel_id TEXT;
    ALTER TABLE guild_settings ADD COLUMN IF NOT EXISTS deleted_msg_log_channel_id TEXT;
    ALTER TABLE guild_settings ADD COLUMN IF NOT EXISTS invite_log_channel_id TEXT;
    ALTER TABLE guild_settings ADD COLUMN IF NOT EXISTS role_log_channel_id TEXT;
    CREATE TABLE IF NOT EXISTS warnings (
      id BIGSERIAL PRIMARY KEY,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS warnings_lookup_idx ON warnings (guild_id, user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS economy (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      coins BIGINT NOT NULL DEFAULT 0,
      xp BIGINT NOT NULL DEFAULT 0,
      last_daily TIMESTAMPTZ,
      last_work TIMESTAMPTZ,
      PRIMARY KEY (guild_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS member_profiles (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      title TEXT,
      work TEXT NOT NULL,
      device TEXT,
      spoken_languages TEXT NOT NULL,
      programming_languages TEXT,
      country TEXT,
      bio TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (guild_id, user_id)
    );
    ALTER TABLE member_profiles ADD COLUMN IF NOT EXISTS title TEXT;
    CREATE TABLE IF NOT EXISTS giveaways (
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT PRIMARY KEY,
      prize TEXT NOT NULL,
      winner_count INTEGER NOT NULL DEFAULT 1,
      ends_at TIMESTAMPTZ NOT NULL,
      ended BOOLEAN NOT NULL DEFAULT FALSE,
      created_by TEXT NOT NULL
    );
  `);
  logger.info('Database schema is ready');
}

export async function getGuildSettings(guildId) {
  const { rows } = await pool.query('SELECT * FROM guild_settings WHERE guild_id = $1', [guildId]);
  return rows[0] ?? {
    guild_id: guildId,
    log_channel_id: null,
    vc_log_channel_id: null,
    deleted_msg_log_channel_id: null,
    invite_log_channel_id: null,
    role_log_channel_id: null,
    welcome_channel_id: null,
    goodbye_channel_id: null,
    autorole_id: null,
    antispam_enabled: false,
    antispam_limit: 6,
    antispam_window_ms: 7000,
  };
}

export async function updateGuildSetting(guildId, column, value) {
  if (!SETTING_COLUMNS.has(column)) throw new Error('Unsupported guild setting');
  await pool.query(
    `INSERT INTO guild_settings (guild_id, ${column}) VALUES ($1, $2)
     ON CONFLICT (guild_id) DO UPDATE SET ${column} = EXCLUDED.${column}, updated_at = NOW()`,
    [guildId, value],
  );
  return getGuildSettings(guildId);
}

export async function addWarning({ guildId, userId, moderatorId, reason }) {
  const { rows } = await pool.query(
    `INSERT INTO warnings (guild_id, user_id, moderator_id, reason)
     VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
    [guildId, userId, moderatorId, reason],
  );
  return rows[0];
}

export async function getWarnings(guildId, userId) {
  const { rows } = await pool.query(
    `SELECT id, moderator_id, reason, created_at FROM warnings
     WHERE guild_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 15`,
    [guildId, userId],
  );
  return rows;
}

async function ensureEconomyRow(guildId, userId, client = pool) {
  await client.query(
    `INSERT INTO economy (guild_id, user_id) VALUES ($1, $2)
     ON CONFLICT (guild_id, user_id) DO NOTHING`, [guildId, userId],
  );
}

export async function getEconomy(guildId, userId) {
  await ensureEconomyRow(guildId, userId);
  const { rows } = await pool.query('SELECT * FROM economy WHERE guild_id = $1 AND user_id = $2', [guildId, userId]);
  return rows[0];
}

export async function grantCoins(guildId, userId, amount) {
  await ensureEconomyRow(guildId, userId);
  const { rows } = await pool.query(
    `UPDATE economy SET coins = coins + $3 WHERE guild_id = $1 AND user_id = $2 RETURNING coins`,
    [guildId, userId, amount],
  );
  return rows[0].coins;
}

export async function transferCoins(guildId, fromUserId, toUserId, amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid transfer amount');
  if (fromUserId === toUserId) throw new Error('You cannot transfer coins to yourself');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await ensureEconomyRow(guildId, fromUserId, client);
    await ensureEconomyRow(guildId, toUserId, client);
    await client.query(
      'SELECT user_id FROM economy WHERE guild_id = $1 AND user_id = ANY($2::text[]) ORDER BY user_id FOR UPDATE',
      [guildId, [fromUserId, toUserId]],
    );
    const debit = await client.query(
      'UPDATE economy SET coins = coins - $3 WHERE guild_id = $1 AND user_id = $2 AND coins >= $3 RETURNING coins',
      [guildId, fromUserId, amount],
    );
    if (!debit.rowCount) {
      await client.query('ROLLBACK');
      return { transferred: false, reason: 'insufficient_funds' };
    }
    const credit = await client.query(
      'UPDATE economy SET coins = coins + $3 WHERE guild_id = $1 AND user_id = $2 RETURNING coins',
      [guildId, toUserId, amount],
    );
    await client.query('COMMIT');
    return { transferred: true, senderCoins: debit.rows[0].coins, recipientCoins: credit.rows[0].coins };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function chargeCoins(guildId, userId, amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid coin charge');
  await ensureEconomyRow(guildId, userId);
  const { rows } = await pool.query(
    'UPDATE economy SET coins = GREATEST(0, coins - $3) WHERE guild_id = $1 AND user_id = $2 RETURNING coins',
    [guildId, userId, amount],
  );
  return rows[0].coins;
}

export async function debitBetCoins(guildId, userId, amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Invalid bet amount');
  await ensureEconomyRow(guildId, userId);
  const { rows } = await pool.query(
    `UPDATE economy SET coins = coins - $3
     WHERE guild_id = $1 AND user_id = $2 AND coins >= $3
     RETURNING coins`,
    [guildId, userId, amount],
  );
  if (!rows.length) return { ok: false, coins: (await getEconomy(guildId, userId)).coins };
  return { ok: true, coins: rows[0].coins };
}

export async function addXp(guildId, userId, amount) {
  await ensureEconomyRow(guildId, userId);
  const { rows } = await pool.query(
    `UPDATE economy SET xp = xp + $3 WHERE guild_id = $1 AND user_id = $2 RETURNING xp`,
    [guildId, userId, amount],
  );
  const xp = Number(rows[0].xp);
  return { xp, level: Math.floor(Math.sqrt(xp / 100)) };
}

export async function claimReward(guildId, userId, type, amount, cooldownMs) {
  const column = type === 'daily' ? 'last_daily' : type === 'work' ? 'last_work' : null;
  if (!column) throw new Error('Invalid reward type');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await ensureEconomyRow(guildId, userId, client);
    const { rows } = await client.query(
      `SELECT coins, ${column} AS claimed_at FROM economy WHERE guild_id = $1 AND user_id = $2 FOR UPDATE`,
      [guildId, userId],
    );
    const last = rows[0].claimed_at ? new Date(rows[0].claimed_at).getTime() : 0;
    const now = Date.now();
    if (last && now - last < cooldownMs) {
      await client.query('ROLLBACK');
      return { claimed: false, remainingMs: cooldownMs - (now - last) };
    }
    const updated = await client.query(
      `UPDATE economy SET coins = coins + $3, ${column} = NOW()
       WHERE guild_id = $1 AND user_id = $2 RETURNING coins`,
      [guildId, userId, amount],
    );
    await client.query('COMMIT');
    return { claimed: true, coins: updated.rows[0].coins };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getLeaderboard(guildId, limit = 10) {
  const { rows } = await pool.query(
    `SELECT user_id, coins, xp FROM economy WHERE guild_id = $1
     ORDER BY coins DESC, xp DESC LIMIT $2`, [guildId, limit],
  );
  return rows;
}

export async function createGiveaway(data) {
  await pool.query(
    `INSERT INTO giveaways (guild_id, channel_id, message_id, prize, winner_count, ends_at, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [data.guildId, data.channelId, data.messageId, data.prize, data.winnerCount, data.endsAt, data.createdBy],
  );
}

export async function getDueGiveaways() {
  const { rows } = await pool.query(
    `SELECT * FROM giveaways WHERE ended = FALSE AND ends_at <= NOW() ORDER BY ends_at ASC LIMIT 20`,
  );
  return rows;
}

export async function getGiveaway(messageId, guildId) {
  const { rows } = await pool.query(
    'SELECT * FROM giveaways WHERE message_id = $1 AND guild_id = $2 AND ended = FALSE',
    [messageId, guildId],
  );
  return rows[0] ?? null;
}

export async function markGiveawayEnded(messageId) {
  await pool.query('UPDATE giveaways SET ended = TRUE WHERE message_id = $1', [messageId]);
}

export async function closeDatabase() {
  await pool.end();
}

export async function saveMemberProfile(guildId, userId, profile) {
  const { rows } = await pool.query(
    `INSERT INTO member_profiles (guild_id, user_id, display_name, title, work, device, spoken_languages, programming_languages, country, bio)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (guild_id, user_id) DO UPDATE SET
       display_name=EXCLUDED.display_name, title=EXCLUDED.title, work=EXCLUDED.work, device=EXCLUDED.device,
       spoken_languages=EXCLUDED.spoken_languages, programming_languages=EXCLUDED.programming_languages,
       country=EXCLUDED.country, bio=EXCLUDED.bio, updated_at=NOW()
     RETURNING *`,
    [guildId, userId, profile.displayName, profile.title, profile.work, profile.device, profile.spokenLanguages, profile.programmingLanguages, profile.country, profile.bio],
  );
  return rows[0];
}

export async function getMemberProfile(guildId, userId) {
  const { rows } = await pool.query('SELECT * FROM member_profiles WHERE guild_id=$1 AND user_id=$2', [guildId, userId]);
  return rows[0] ?? null;
}
