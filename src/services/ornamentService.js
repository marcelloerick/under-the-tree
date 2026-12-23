import { createClient } from '@supabase/supabase-js';
import { MAX_MESSAGE_LENGTH, ORNAMENT_TYPE_IDS } from '../config/constants.js';
import {
  computeInitialOrnamentPosition,
  normalizeOrnamentPosition,
} from '../scene/treeMath.js';
import { getEditToken, removeEditToken, saveEditToken } from './tokenStore.js';

const LOCAL_STORE_KEY = 'pohon_natal_2026_local_ornaments_v4';

function createUuidFallback() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function readLocalOrnaments() {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const ornaments = parsed.filter(
      (ornament) => !String(ornament?.id ?? '').startsWith('seed-')
    );
    if (ornaments.length !== parsed.length) {
      writeLocalOrnaments(ornaments);
    }
    return ornaments;
  } catch {
    return [];
  }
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

  function subscribeOrnaments(onChange, onDelete) {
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
            onChange?.(payload.new);
          } else if (payload?.eventType === 'DELETE' && payload.old?.id) {
            onDelete?.(payload.old.id);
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
      const coords = computeInitialOrnamentPosition(list.length, ornament_type);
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

    const projected = normalizeOrnamentPosition(coords.x, coords.y, coords.z);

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

  async function deleteOrnament(id) {
    const editToken = getEditToken(id);
    if (!editToken) {
      throw new Error('Kamu hanya bisa menghapus ornamen milikmu sendiri.');
    }

    if (isLocalMode) {
      const list = readLocalOrnaments();
      const next = list.filter((item) => item.id !== id);
      if (next.length === list.length) {
        throw new Error('Ornamen tidak ditemukan.');
      }
      writeLocalOrnaments(next);
      removeEditToken(id);
      return { id };
    }

    const res = await fetch(`/api/ornaments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ editToken }),
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Gagal menghapus ornamen.');
    }
    removeEditToken(id);
    return { id };
  }

  return {
    isLocalMode,
    fetchOrnaments,
    subscribeOrnaments,
    createOrnament,
    updateOrnamentPosition,
    deleteOrnament,
  };
}
