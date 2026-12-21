// This profile has no free text. Require canonical tokens (including integer spelling)
// so JSON.parse cannot silently collapse duplicate keys or round fractional inputs.
export function decode(bytes, limit, depth) {
  if (!bytes.length || bytes.length > limit) throw Error('Invalid resource length')
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  let level = 0
  for (const c of text) {
    if (c === '[' || c === '{') level++
    if (c === ']' || c === '}') level--
    if (level > depth) throw Error('Resource nesting limit')
  }
  const data = JSON.parse(text)
  if (JSON.stringify(data) !== text.replace(/[ \t\r\n]/g, '')) throw Error('Noncanonical resource')
  return data
}
