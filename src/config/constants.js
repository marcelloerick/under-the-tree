export const MAX_MESSAGE_LENGTH = 140;

export const ORNAMENT_TYPES = [
  { id: 'bauble', label: 'Bola', icon: '🔮', defaultZone: 'tree' },
  { id: 'star', label: 'Bintang', icon: '⭐', defaultZone: 'tree' },
  { id: 'candy', label: 'Permen', icon: '🍬', defaultZone: 'tree' },
  { id: 'bell', label: 'Lonceng', icon: '🔔', defaultZone: 'tree' },
  { id: 'gift', label: 'Hadiah', icon: '🎁', defaultZone: 'tree' },
  { id: 'snowman', label: 'Snowman', icon: '⛄', defaultZone: 'ground' },
  { id: 'carrot', label: 'Wortel', icon: '🥕', defaultZone: 'ground' },
  { id: 'reindeer', label: 'Mini Rusa', icon: '🦌', defaultZone: 'ground' },
  { id: 'penguin', label: 'Penguin', icon: '🐧', defaultZone: 'ground' },
  { id: 'corgi', label: 'Corgi', icon: '🐶', defaultZone: 'ground' },
  { id: 'paper', label: 'Kertas Pesan', icon: '📝', defaultZone: 'board' },
];

export const ORNAMENT_TYPE_IDS = ORNAMENT_TYPES.map((t) => t.id);

export const GROUND_DEFAULT_ORNAMENT_TYPES = new Set(
  ORNAMENT_TYPES.filter((t) => t.defaultZone === 'ground').map((t) => t.id)
);

export const BOARD_DEFAULT_ORNAMENT_TYPES = new Set(
  ORNAMENT_TYPES.filter((t) => t.defaultZone === 'board').map((t) => t.id)
);

export const ORNAMENT_COLORS = [
  '#e63946',
  '#f4c430',
  '#2ec4b6',
  '#4ea8de',
  '#ff758f',
  '#9b5de5',
  '#f8f9fa',
  '#e76f51',
];

export const TREE_TIERS = [
  { radius: 2.38, height: 1.9, y: 1.82, color: 0x133a27, segs: 16, seed: 0.2 },
  { radius: 2.02, height: 1.75, y: 2.68, color: 0x16442e, segs: 15, seed: 1.1 },
  { radius: 1.62, height: 1.58, y: 3.55, color: 0x194b33, segs: 14, seed: 2.3 },
  { radius: 1.2, height: 1.38, y: 4.38, color: 0x1c5237, segs: 13, seed: 3.5 },
  { radius: 0.78, height: 1.22, y: 5.18, color: 0x205b3e, segs: 12, seed: 4.7 },
];

export const TREE_BOUNDS = {
  minY: 1.05,
  maxY: 5.55,
  baseRadius: 2.25,
  topRadius: 0.22,
  surfaceOffset: 0.06,
};
