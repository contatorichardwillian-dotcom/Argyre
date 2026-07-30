/**
 * warningStore.js
 *
 * Persists warnings to a JSON file so they survive bot restarts.
 * File location: artifacts/discord-bot/data/warnings.json
 *
 * Schema:
 * {
 *   "<userId>": [
 *     {
 *       "id": "<uuid-like string>",
 *       "userId": "<string>",
 *       "moderatorId": "<string>",
 *       "reason": "<string>",
 *       "guildId": "<string>",
 *       "createdAt": "<ISO 8601 string>"
 *     },
 *     ...
 *   ],
 *   ...
 * }
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR  = join(__dirname, '../../data');
const DATA_FILE = join(DATA_DIR, 'warnings.json');

/** Ensure the data directory and file exist. */
function ensureFile() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(DATA_FILE)) writeFileSync(DATA_FILE, '{}', 'utf8');
}

/** Load the full warnings map from disk. */
function load() {
  ensureFile();
  try {
    return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return {};
  }
}

/** Write the full warnings map to disk. */
function save(data) {
  ensureFile();
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Add a warning for a user and persist it immediately.
 * @returns {object} The created warning entry.
 */
export function addWarning({ userId, moderatorId, reason, guildId }) {
  const data = load();
  if (!data[userId]) data[userId] = [];

  const entry = {
    id: randomUUID(),
    userId,
    moderatorId,
    reason,
    guildId,
    createdAt: new Date().toISOString(),
  };

  data[userId].push(entry);
  save(data);
  return entry;
}

/**
 * Get all warnings for a user (across all guilds, or filtered by one).
 * @param {string} userId
 * @param {string} [guildId] - Optional guild filter.
 * @returns {object[]}
 */
export function getWarnings(userId, guildId) {
  const data = load();
  const warnings = data[userId] ?? [];
  return guildId ? warnings.filter(w => w.guildId === guildId) : warnings;
}

/**
 * Count warnings for a user in a guild.
 */
export function countWarnings(userId, guildId) {
  return getWarnings(userId, guildId).length;
}

/**
 * Remove a warning by its UUID.
 * @param {string} warningId
 * @returns {object|null} The removed entry, or null if not found.
 */
export function removeWarning(warningId) {
  const data = load();
  for (const userId of Object.keys(data)) {
    const idx = data[userId].findIndex(w => w.id === warningId);
    if (idx !== -1) {
      const [removed] = data[userId].splice(idx, 1);
      if (data[userId].length === 0) delete data[userId];
      save(data);
      return removed;
    }
  }
  return null;
}
