export const MUSIC_GENRES = [
  'Indie Rock',
  'Alternatif',
  'Pop',
  'Hip-Hop',
  'Elektronik',
  'Caz',
  'Metal',
  'Akustik',
];

export const INSTRUMENTS = [
  'Vokal',
  'Gitar',
  'Bas',
  'Davul',
  'Klavye',
  'Prodüktör',
];

const EMOJI: Record<string, string> = {
  Vokal: '🎤',
  Gitar: '🎸',
  Bas: '🎵',
  Davul: '🥁',
  Klavye: '🎹',
  Prodüktör: '🎧',
  'Indie Rock': '🌿',
  Alternatif: '🌀',
  Pop: '🌟',
  'Hip-Hop': '🔥',
  Elektronik: '⚡',
  Caz: '🎷',
  Metal: '🤘',
  Akustik: '🪕',
  Diğer: '✨',
};

/** Yalnızca gösterim içindir; veritabanına emojisiz ad yazılır. */
export function withEmoji(name: string): string {
  return EMOJI[name] ? `${EMOJI[name]} ${name}` : name;
}
