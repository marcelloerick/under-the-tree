export const MAX_MESSAGE_LENGTH = 140;

export const ORNAMENT_TYPES = [
  { id: 'bauble', label: 'Bola', icon: '🔮' },
  { id: 'star', label: 'Bintang', icon: '⭐' },
  { id: 'candy', label: 'Permen', icon: '🍬' },
  { id: 'bell', label: 'Lonceng', icon: '🔔' },
  { id: 'gift', label: 'Hadiah', icon: '🎁' },
];

export const ORNAMENT_TYPE_IDS = ORNAMENT_TYPES.map((t) => t.id);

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

export const TREE_BOUNDS = {
  minY: 1.05,
  maxY: 5.75,
  baseRadius: 2.25,
  topRadius: 0.22,
  surfaceOffset: 0.14,
};
