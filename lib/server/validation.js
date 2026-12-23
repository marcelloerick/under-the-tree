import { MAX_MESSAGE_LENGTH, ORNAMENT_TYPE_IDS } from '../../src/config/constants.js';
import { isValidOrnamentPosition } from '../../src/scene/treeMath.js';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

const PROFANITY_LIST = [
  'anjing',
  'anjir',
  'bangsat',
  'bajingan',
  'babi',
  'brengsek',
  'goblok',
  'tolol',
  'kontol',
  'memek',
  'ngentot',
  'pepek',
  'jancok',
  'jancuk',
  'cok',
  'lonte',
  'pelacur',
  'perek',
  'kampret',
  'keparat',
  'fuck',
  'fucking',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'cunt',
  'dick',
  'pussy',
  'nigger',
  'faggot',
];

const PROFANITY_RE = new RegExp(`\\b(${PROFANITY_LIST.join('|')})\\b`, 'i');

export function sanitizeMessage(raw) {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function containsProfanity(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return false;
  }
  return PROFANITY_RE.test(text);
}

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value);
}

export function validateCreatePayload(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, data: null, error: 'Data kiriman tidak valid.' };
  }

  const message = sanitizeMessage(body.message);
  if (message.length === 0) {
    return { ok: false, data: null, error: 'Pesan tidak boleh kosong.' };
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      data: null,
      error: `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`,
    };
  }
  if (containsProfanity(message)) {
    return {
      ok: false,
      data: null,
      error: 'Mohon gunakan kata-kata yang sopan dan hangat ya.',
    };
  }

  const ornamentType = typeof body.ornament_type === 'string' ? body.ornament_type : '';
  if (!ORNAMENT_TYPE_IDS.includes(ornamentType)) {
    return { ok: false, data: null, error: 'Jenis ornamen tidak valid.' };
  }

  const color = typeof body.color === 'string' ? body.color.trim().toLowerCase() : '';
  if (!HEX_COLOR_RE.test(color)) {
    return { ok: false, data: null, error: 'Warna ornamen tidak valid.' };
  }

  let position = null;
  const hasAnyCoord = body.x !== undefined || body.y !== undefined || body.z !== undefined;
  if (hasAnyCoord) {
    const x = Number(body.x);
    const y = Number(body.y);
    const z = Number(body.z);
    if (!isValidOrnamentPosition(x, y, z)) {
      return { ok: false, data: null, error: 'Posisi ornamen di luar area yang diperbolehkan.' };
    }
    position = { x, y, z };
  }

  return {
    ok: true,
    data: {
      message,
      ornament_type: ornamentType,
      color,
      position,
    },
    error: null,
  };
}

export function validateDeletePayload(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, data: null, error: 'Data hapus tidak valid.' };
  }

  const editToken = typeof body.editToken === 'string' ? body.editToken.trim() : '';
  if (!editToken) {
    return { ok: false, data: null, error: 'Token edit diperlukan.' };
  }

  return { ok: true, data: { editToken }, error: null };
}

export function validatePositionPayload(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, data: null, error: 'Data posisi tidak valid.' };
  }

  const x = typeof body.x === 'number' ? body.x : NaN;
  const y = typeof body.y === 'number' ? body.y : NaN;
  const z = typeof body.z === 'number' ? body.z : NaN;

  if (!isValidOrnamentPosition(x, y, z)) {
    return { ok: false, data: null, error: 'Posisi ornamen di luar area yang diperbolehkan.' };
  }

  const editToken = typeof body.editToken === 'string' ? body.editToken.trim() : '';
  if (!editToken) {
    return { ok: false, data: null, error: 'Token edit diperlukan.' };
  }

  return {
    ok: true,
    data: { x, y, z, editToken },
    error: null,
  };
}
