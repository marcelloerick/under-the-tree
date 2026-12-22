import { createClient } from '@supabase/supabase-js';
import { MAX_MESSAGE_LENGTH, ORNAMENT_TYPE_IDS } from '../config/constants.js';
import { computeSpiralPosition, projectToTreeSurface } from '../scene/treeMath.js';
import { getEditToken, saveEditToken } from './tokenStore.js';

const LOCAL_STORE_KEY = 'pohon_natal_2026_local_ornaments';

const SEED_MESSAGES = [
  {
    message: 'Selamat Natal 2026! Semoga damai dan sukacita selalu menyertai kita semua.',
    ornament_type: 'bauble',
    color: '#e63946',
  },
  {
    message: 'Terima kasih buat semua kenangan hangat tahun ini. Tetap semangat menuju 2027!',
    ornament_type: 'star',
    color: '#f4c430',
  },
  {
    message: 'Semoga keluarga di rumah selalu sehat, bahagia, dan penuh tawa.',
    ornament_type: 'gift',
    color: '#2ec4b6',
  },
  {
    message: 'Doa kecil untuk siapapun yang membaca ini: semoga hari-harimu ringan dan hangat.',
    ornament_type: 'bell',
    color: '#4ea8de',
  },
  {
    message: 'Akhir tahun waktunya beristirahat sejenak dan bersyukur atas hal-hal kecil.',
    ornament_type: 'candy',
    color: '#ff758f',
  },
  {
    message: 'Semoga tahun depan membawa banyak kabar baik dan mimpi yang terwujud!',
    ornament_type: 'bauble',
    color: '#9b5de5',
  },
];

function createUuidFallback() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function readLocalOrnaments() {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // lanjutkan dengan seed
  }

  const now = Date.now();
  const seeded = SEED_MESSAGES.map((item, idx) => {
    const pos = computeSpiralPosition(idx * 4);
    const createdAt = new Date(now - (SEED_MESSAGES.length - idx) * 600000).toISOString();
    return {
      id: `seed-${idx + 1}`,
      message: item.message,
      ornament_type: item.ornament_type,
      color: item.color,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      created_at: createdAt,
      updated_at: createdAt,
    };
  });

  writeLocalOrnaments(seeded);
  return seeded;
}

function writeLocalOrnaments(list) {
  try {
    window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(list));
  } catch {
    // Abaikan error penyimpanan
  }
}

export function createOrnamentService() {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const isLocalMode = !supabaseUrl || !supabaseAnonKey;

  const supabase = isLocalMode
    ? null
    : createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false },
      });

  async function fetchOrnaments() {
    if (isLocalMode) {
      return readLocalOrnaments();
    }

    const { data, error } = await supabase
      .from('ornaments')
      .select('id, message, ornament_type, color, x, y, z, created_at, updated_at')
      .order('created_at', { ascending: true })
      .limit(500);

    if (error) {
      throw new Error('Gagal memuat ornamen dari pohon.');
    }
    return data || [];
  }

  function subscribeOrnaments(onChange) {
    if (isLocalMode || !supabase) {
      return () => {};
    }

    const channel = supabase
      .channel('pohon-natal-2026-ornaments')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ornaments' },
        (payload) => {
          if (payload?.new && (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE')) {
            onChange(payload.new);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  async function createOrnament({ message, ornament_type, color }) {
    const cleanMessage = String(message || '').trim();
    if (!cleanMessage) {
      throw new Error('Pesan tidak boleh kosong.');
    }
    if (cleanMessage.length > MAX_MESSAGE_LENGTH) {
      throw new Error(`Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
    }
    if (!ORNAMENT_TYPE_IDS.includes(ornament_type)) {
      throw new Error('Pilih jenis ornamen terlebih dahulu.');
    }

    if (isLocalMode) {
      const list = readLocalOrnaments();
      const coords = computeSpiralPosition(list.length);
      const nowIso = new Date().toISOString();
      const ornament = {
        id: createUuidFallback(),
        message: cleanMessage,
        ornament_type,
        color,
        x: coords.x,
        y: coords.y,
        z: coords.z,
        created_at: nowIso,
        updated_at: nowIso,
      };
      list.push(ornament);
      writeLocalOrnaments(list);
      saveEditToken(ornament.id, `local-token-${ornament.id}`);
      return ornament;
    }

    const res = await fetch('/api/ornaments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: cleanMessage,
        ornament_type,
        color,
      }),
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Gagal memasang ornamen.');
    }

    if (payload.ornament?.id && payload.editToken) {
      saveEditToken(payload.ornament.id, payload.editToken);
    }
    return payload.ornament;
  }

  async function updateOrnamentPosition(id, coords) {
    const editToken = getEditToken(id);
    if (!editToken) {
      throw new Error('Kamu hanya bisa menggeser ornamen milikmu sendiri.');
    }

    const projected = projectToTreeSurface(coords.x, coords.y, coords.z);

    if (isLocalMode) {
      const list = readLocalOrnaments();
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) {
        throw new Error('Ornamen tidak ditemukan.');
      }
      const updated = {
        ...list[idx],
        x: projected.x,
        y: projected.y,
        z: projected.z,
        updated_at: new Date().toISOString(),
      };
      list[idx] = updated;
      writeLocalOrnaments(list);
      return updated;
    }

    const res = await fetch(`/api/ornaments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        x: projected.x,
        y: projected.y,
        z: projected.z,
        editToken,
      }),
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Gagal menyimpan posisi ornamen.');
    }
    return payload.ornament;
  }

  return {
    isLocalMode,
    fetchOrnaments,
    subscribeOrnaments,
    createOrnament,
    updateOrnamentPosition,
  };
}
