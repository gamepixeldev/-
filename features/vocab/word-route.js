export function parseWordIds(value) {
  if (typeof value !== 'string') return []
  let decoded = value
  try { decoded = decodeURIComponent(value) } catch (_) {}
  return decoded.split(',').map(id => id.trim()).filter(Boolean)
}
