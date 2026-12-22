import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { isValidUuid, validatePositionPayload } from '../../lib/server/validation.js';
import { verifyTokenHash } from '../../lib/server/security.js';
import { normalizeOrnamentPosition } from '../../src/scene/treeMath.js';

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'PATCH, OPTIONS');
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

export function createUpdateOrnamentHandler(deps = {}) {
  const getClient = deps.getSupabaseAdmin || getSupabaseAdmin;
  const getNowIso = deps.nowIso || (() => new Date().toISOString());

  return async function handler(req, res) {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    if (req.method !== 'PATCH') {
      res.setHeader('Allow', 'PATCH, OPTIONS');
      return res.status(405).json({ error: 'Metode tidak didukung.' });
    }

    const id = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
    if (!isValidUuid(id)) {
      return res.status(400).json({ error: 'ID ornamen tidak valid.' });
    }

    const body = parseBody(req);
    if (body === null) {
      return res.status(400).json({ error: 'Format JSON tidak valid.' });
    }

    const validation = validatePositionPayload(body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    let supabase;
    try {
      supabase = getClient();
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Server belum terkonfigurasi.' });
    }

    const { data: secret, error: lookupError } = await supabase
      .from('ornament_secrets')
      .select('ornament_id, edit_token_hash')
      .eq('ornament_id', id)
      .maybeSingle();

    if (lookupError) {
      return res.status(500).json({ error: 'Gagal memeriksa kepemilikan ornamen.' });
    }

    if (!secret) {
      return res.status(404).json({ error: 'Ornamen tidak ditemukan.' });
    }

    if (!verifyTokenHash(validation.data.editToken, secret.edit_token_hash)) {
      return res.status(403).json({
        error: 'Kamu hanya bisa menggeser ornamen milikmu sendiri.',
      });
    }

    const projected = normalizeOrnamentPosition(
      validation.data.x,
      validation.data.y,
      validation.data.z
    );

    const { data: updated, error: updateError } = await supabase
      .from('ornaments')
      .update({
        x: projected.x,
        y: projected.y,
        z: projected.z,
        updated_at: getNowIso(),
      })
      .eq('id', id)
      .select('id, message, ornament_type, color, x, y, z, created_at, updated_at')
      .single();

    if (updateError || !updated) {
      return res.status(500).json({ error: 'Gagal memperbarui posisi ornamen.' });
    }

    return res.status(200).json({ ornament: updated });
  };
}

export default createUpdateOrnamentHandler();
