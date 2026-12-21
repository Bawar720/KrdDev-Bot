import fs from 'node:fs';
import path from 'node:path';

const filePath = path.resolve(process.cwd(), 'data.json');
const tempPath = `${filePath}.tmp`;
const defaultData = () => ({ xp: {}, reactionRoles: {} });

let data = defaultData();
let saveTimer;

try {
  if (fs.existsSync(filePath)) {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    data = {
      xp: parsed.xp && typeof parsed.xp === 'object' ? parsed.xp : {},
      reactionRoles: parsed.reactionRoles && typeof parsed.reactionRoles === 'object'
        ? parsed.reactionRoles : {},
    };
  }
} catch (error) {
  console.error('Could not read data.json. Starting with an empty data store.', error);
}

export function flushStore() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = undefined;
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2));
    fs.renameSync(tempPath, filePath);
  } catch (error) {
    console.error('Could not save bot data:', error);
  }
}

function saveSoon() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushStore, 700);
  saveTimer.unref?.();
}

export function getProfile(guildId, userId) {
  const profile = data.xp[guildId]?.[userId];
  return profile ? { ...profile } : { xp: 0, level: 0, lastMessageAt: 0 };
}

export function awardXp(guildId, userId, now, amount) {
  data.xp[guildId] ??= {};
  const profile = data.xp[guildId][userId] ??= {
    xp: 0,
    level: 0,
    lastMessageAt: 0,
  };

  if (now - profile.lastMessageAt < 60_000) {
    return { awarded: false, profile: { ...profile }, amount: 0, leveledUp: false };
  }

  profile.lastMessageAt = now;
  profile.xp += amount;
  let leveledUp = false;

  while (profile.xp >= 100 + profile.level * 50) {
    profile.xp -= 100 + profile.level * 50;
    profile.level += 1;
    leveledUp = true;
  }

  saveSoon();
  return { awarded: true, profile: { ...profile }, amount, leveledUp };
}

export function getLeaderboard(guildId, limit = 10) {
  const members = Object.entries(data.xp[guildId] || {}).map(([userId, profile]) => ({
    userId,
    xp: Number(profile.xp) || 0,
    level: Number(profile.level) || 0,
  }));
  return members.sort((a, b) => b.level - a.level || b.xp - a.xp).slice(0, limit);
}

export function saveReactionRole(messageId, record) {
  data.reactionRoles[messageId] = record;
  saveSoon();
}

export function getReactionRole(messageId) {
  return data.reactionRoles[messageId] || null;
}
