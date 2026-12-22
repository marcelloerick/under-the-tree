import { getSupabaseAdmin } from '../lib/server/supabaseAdmin.js';
import { validateCreatePayload } from '../lib/server/validation.js';
import {
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  extractClientIp,
  generateEditToken,
  hashIp,
  hashToken,
} from '../lib/server/security.js';
import {
  computeInitialOrnamentPosition,
  normalizeOrnamentPosition,
} from '../src/scene/treeMath.js';

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return req.body;
}

export function createOrnamentsHandler(deps = {}) {
  const getClient = deps.getSupabaseAdmin || getSupabaseAdmin;
  const getNow = deps.now || (() => Date.now());
  const makeToken = deps.generateEditToken || generateEditToken;
  const getSalt = deps.getSalt || (() => process.env.RATE_LIMIT_SALT);

  return async function handler(req, res) {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    let supabase;
    try {
      supabase = getClient();
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Server belum terkonfigurasi.' });
    }

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('ornaments')
        .select('id, message, ornament_type, color, x, y, z, created_at, updated_at')
        .order('created_at', { ascending: true })
        .limit(500);

      if (error) {
        return res.status(500).json({ error: 'Gagal memuat ornamen.' });
      }
      return res.status(200).json({ ornaments: data || [] });
    }

    if (req.method === 'POST') {
      const body = parseBody(req);
      if (body === null) {
        return res.status(400).json({ error: 'Format JSON tidak valid.' });
      }

      const validation = validateCreatePayload(body);
      if (!validation.ok) {
        return res.status(400).json({ error: validation.error });
      }

      const ip = extractClientIp(req);
      const salt = getSalt();
      if (typeof salt !== 'string' || !salt.trim()) {
        return res.status(500).json({
          error: 'Konfigurasi server belum lengkap (RATE_LIMIT_SALT).',
        });
      }

      const ipHash = hashIp(ip, salt);
      const windowStartIso = new Date(getNow() - RATE_LIMIT_WINDOW_MS).toISOString();

      const { count: recentCount, error: rateError } = await supabase
        .from('ornament_secrets')
        .select('*', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .gte('created_at', windowStartIso);

      if (rateError) {
        return res.status(500).json({ error: 'Gagal memeriksa batas kiriman.' });
      }

      if ((recentCount || 0) >= RATE_LIMIT_MAX) {
        return res.status(429).json({
          error: 'Terlalu banyak kiriman. Coba lagi nanti ya.',
        });
      }

      let coords;
      if (validation.data.position) {
        coords = normalizeOrnamentPosition(
          validation.data.position.x,
          validation.data.position.y,
          validation.data.position.z
        );
      } else {
        const { count: totalCount } = await supabase
          .from('ornaments')
          .select('*', { count: 'exact', head: true });
        coords = computeInitialOrnamentPosition(totalCount || 0, validation.data.ornament_type);
      }

      const editToken = makeToken();
      const editTokenHash = hashToken(editToken);

      const { data: ornament, error: insertError } = await supabase
        .from('ornaments')
        .insert({
          message: validation.data.message,
          ornament_type: validation.data.ornament_type,
          color: validation.data.color,
          x: coords.x,
          y: coords.y,
          z: coords.z,
        })
        .select('id, message, ornament_type, color, x, y, z, created_at, updated_at')
        .single();

      if (insertError || !ornament) {
        return res.status(500).json({ error: 'Gagal menyimpan ornamen.' });
      }

      const { error: secretError } = await supabase.from('ornament_secrets').insert({
        ornament_id: ornament.id,
        edit_token_hash: editTokenHash,
        ip_hash: ipHash,
      });

      if (secretError) {
        await supabase.from('ornaments').delete().eq('id', ornament.id);
        return res.status(500).json({ error: 'Gagal menyimpan keamanan ornamen.' });
      }

      return res.status(201).json({ ornament, editToken });
    }

    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'Metode tidak didukung.' });
  };
}

export default createOrnamentsHandler();
