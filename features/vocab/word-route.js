export function parseWordIds(value) {
  if (typeof value !== 'string') return []
  let decoded = value
  // A word sequence may pass through detail -> question -> spelling routes.
  // Some mini-program runtimes leave percent-encoded commas in onLoad options,
  // and forwarding the value can encode it again. Decode a few layers so the
  // sequence remains a list instead of collapsing into one malformed ID.
  for (let i = 0; i < 3; i++) {
    try {
      const next = decodeURIComponent(decoded)
      if (next === decoded) break
      decoded = next
    } catch (_) { break }
  }
  return decoded.split(',').map(id => id.trim()).filter(Boolean)
}

let pendingWord = null

export function setPendingWord(word) { pendingWord = word }
export function consumePendingWord() { const word = pendingWord; pendingWord = null; return word }
