import type {
  AIPersonality,
  BorderMode,
  GameMode,
  PlayerSetup,
  TankModelId,
  TerrainProfile,
  WorldTheme,
} from './types';

const STORAGE_KEY = 'cinderfront_settings_v1';
const LEGACY_STORAGE_KEY = 'scorched_tanks_settings_v1';

const VALID_THEMES: WorldTheme[] = ['highlands', 'desert', 'arctic', 'volcanic'];
const VALID_PROFILES: TerrainProfile[] = [
  'random',
  'alpine',
  'peaks',
  'mesas',
  'hills',
];
const VALID_BORDERS: BorderMode[] = ['open', 'bounce', 'wrap'];
const VALID_MODES: GameMode[] = ['normal', 'tester'];
const VALID_MODELS: TankModelId[] = ['slug', 'goliath', 'viper', 'walker'];
const VALID_PERSONALITIES: AIPersonality[] = [
  'rookie',
  'gunner',
  'sniper',
  'chaotic',
];
const VALID_ROUNDS = [0, 3, 5, 10];

export interface SavedSettings {
  theme: WorldTheme;
  profile: TerrainProfile;
  borders: BorderMode;
  mode: GameMode;
  maxRounds: number;
  muted: boolean;
  playerCount: number;
  playersSetup: PlayerSetup[];
}

export function loadSettings(): Partial<SavedSettings> | null {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || typeof data !== 'object') return null;

    const out: Partial<SavedSettings> = {};
    if (VALID_THEMES.includes(data.theme as WorldTheme)) {
      out.theme = data.theme as WorldTheme;
    }
    if (VALID_PROFILES.includes(data.profile as TerrainProfile)) {
      out.profile = data.profile as TerrainProfile;
    }
    if (VALID_BORDERS.includes(data.borders as BorderMode)) {
      out.borders = data.borders as BorderMode;
    }
    if (VALID_MODES.includes(data.mode as GameMode)) {
      out.mode = data.mode as GameMode;
    }
    if (
      typeof data.maxRounds === 'number' &&
      VALID_ROUNDS.includes(data.maxRounds)
    ) {
      out.maxRounds = data.maxRounds;
    }
    if (typeof data.muted === 'boolean') {
      out.muted = data.muted;
    }
    if (
      typeof data.playerCount === 'number' &&
      data.playerCount >= 2 &&
      data.playerCount <= 8
    ) {
      out.playerCount = Math.round(data.playerCount);
    }
    if (Array.isArray(data.playersSetup)) {
      const cleaned: PlayerSetup[] = [];
      for (const item of data.playersSetup.slice(0, 8)) {
        if (!item || typeof item !== 'object') continue;
        const p = item as Record<string, unknown>;
        if (typeof p.name !== 'string' || typeof p.color !== 'string') continue;
        const model = VALID_MODELS.includes(p.model as TankModelId)
          ? (p.model as TankModelId)
          : 'slug';
        const aiPersonality = VALID_PERSONALITIES.includes(
          p.aiPersonality as AIPersonality
        )
          ? (p.aiPersonality as AIPersonality)
          : 'gunner';
        cleaned.push({
          name: p.name.slice(0, 18) || 'Tanque',
          isAI: Boolean(p.isAI),
          aiPersonality,
          color: p.color,
          model,
        });
      }
      if (cleaned.length >= 2) {
        out.playersSetup = cleaned;
      }
    }
    return out;
  } catch {
    return null;
  }
}

export function saveSettings(settings: SavedSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}
