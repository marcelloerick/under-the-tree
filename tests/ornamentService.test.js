import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createOrnamentService } from '../src/services/ornamentService.js';

const LOCAL_STORE_KEY = 'pohon_natal_2026_local_ornaments_v4';
const originalWindow = globalThis.window;
let storage;

describe('ornament service local mode', () => {
  beforeEach(() => {
    const values = new Map();
    storage = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    };
    globalThis.window = { localStorage: storage };
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
  });

  it('starts without example ornaments', async () => {
    const service = createOrnamentService();

    await expect(service.fetchOrnaments()).resolves.toEqual([]);
    expect(storage.getItem(LOCAL_STORE_KEY)).toBeNull();
  });

  it('removes stored example ornaments while preserving user-created ornaments', async () => {
    const userOrnament = {
      id: 'user-created',
      message: 'Pesan saya',
      ornament_type: 'bauble',
      color: '#e63946',
    };
    storage.setItem(
      LOCAL_STORE_KEY,
      JSON.stringify([{ id: 'seed-1' }, userOrnament, { id: 'seed-2' }])
    );
    const service = createOrnamentService();

    await expect(service.fetchOrnaments()).resolves.toEqual([userOrnament]);
    expect(JSON.parse(storage.getItem(LOCAL_STORE_KEY))).toEqual([userOrnament]);
  });

  it('deletes only owned local ornaments and removes their edit token', async () => {
    const service = createOrnamentService();
    const first = await service.createOrnament({
      message: 'Hapus saya',
      ornament_type: 'bauble',
      color: '#e63946',
    });
    const second = await service.createOrnament({
      message: 'Simpan saya',
      ornament_type: 'star',
      color: '#f4c430',
    });

    await expect(service.deleteOrnament(first.id)).resolves.toEqual({ id: first.id });
    await expect(service.fetchOrnaments()).resolves.toEqual([second]);
    await expect(service.deleteOrnament(first.id)).rejects.toThrow('hanya bisa menghapus');
  });
});
