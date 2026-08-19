import { ALLOWED_GUILD_IDS, ALLOWED_USER_IDS } from './config.js';

export function checkGuildPermission(guildId) {
  if (!ALLOWED_GUILD_IDS) return true;
  const allowedList = ALLOWED_GUILD_IDS.split(',').map(id => id.trim());
  return !!guildId && allowedList.includes(guildId);
}

export function checkUserPermission(userId) {
  if (!ALLOWED_USER_IDS) return true;
  const allowedList = ALLOWED_USER_IDS.split(',').map(id => id.trim());
  return allowedList.includes(userId);
}
