export function formatBeijingDateTime(value) {
  if (!value) return ''
  let source = String(value).trim().replace(' ', 'T')
  source = source.replace(/\.(\d{3})\d+(?=Z|[+-]\d{2}:?\d{2}$)/i, '.$1')
  source = source.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
  if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(source)) source += 'Z'

  const parsed = new Date(source)
  if (Number.isNaN(parsed.getTime())) return ''
  const beijing = new Date(parsed.getTime() + 8 * 60 * 60 * 1000)
  const pad = number => String(number).padStart(2, '0')
  return `${beijing.getUTCFullYear()}/${pad(beijing.getUTCMonth() + 1)}/${pad(beijing.getUTCDate())} ${pad(beijing.getUTCHours())}:${pad(beijing.getUTCMinutes())}:${pad(beijing.getUTCSeconds())}`
}
