import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDefaultProfile, type PlayerProfile } from '@splashdown/shared';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, 'data', 'profiles.json');

type ProfileMap = Record<string, PlayerProfile>;

function load(): ProfileMap {
  try {
    if (!existsSync(DATA_FILE)) return {};
    return JSON.parse(readFileSync(DATA_FILE, 'utf-8')) as ProfileMap;
  } catch {
    return {};
  }
}

function persist(map: ProfileMap) {
  try {
    mkdirSync(dirname(DATA_FILE), { recursive: true });
    writeFileSync(DATA_FILE, JSON.stringify(map, null, 2));
  } catch (err) {
    console.error('[profileStore] failed to persist', err);
  }
}

/**
 * Minimal file-backed profile store. Good enough for a single-process party
 * game server — swap for a real database without touching callers if
 * SPLASHDOWN ever needs horizontal scaling.
 */
export class ProfileStore {
  private profiles: ProfileMap = load();

  /** Looks up a returning player by name (case-insensitive) or creates a fresh profile. */
  getOrCreate(name: string): PlayerProfile {
    const key = name.trim().toLowerCase();
    const existing = Object.values(this.profiles).find((p) => p.name.toLowerCase() === key);
    if (existing) return existing;
    const id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const profile = createDefaultProfile(id, name.trim() || 'Player');
    this.profiles[id] = profile;
    persist(this.profiles);
    return profile;
  }

  save(profile: PlayerProfile) {
    this.profiles[profile.id] = profile;
    persist(this.profiles);
  }
}
