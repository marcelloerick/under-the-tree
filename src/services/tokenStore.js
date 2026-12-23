const STORAGE_KEY = 'pohon_natal_2026_tokens';

function readTokens() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeTokens(tokens) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    // Abaikan error quota / private browsing
  }
}

export function saveEditToken(id, token) {
  if (!id || !token) return;
  const tokens = readTokens();
  tokens[id] = token;
  writeTokens(tokens);
}

export function removeEditToken(id) {
  if (!id) return;
  const tokens = readTokens();
  if (!(id in tokens)) return;
  delete tokens[id];
  writeTokens(tokens);
}

export function getEditToken(id) {
  if (!id) return null;
  const tokens = readTokens();
  return typeof tokens[id] === 'string' ? tokens[id] : null;
}

export function isOwnedOrnament(id) {
  return Boolean(getEditToken(id));
}
