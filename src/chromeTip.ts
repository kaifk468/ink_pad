/** Desktop chrome tooltips: split a native title like "Undo (Ctrl+Z)" into a name and shortcut chips for the custom tooltip pill. Pure, tested. */
export type ChromeTip = { name: string; keys: string[] }

const KEY_PART = /^(Ctrl|Cmd|Shift|Alt|Option|Esc|Enter|Tab|Space|Del|Delete|Backspace|F\d{1,2}|[A-Z0-9]|[+\-=?/.,\[\]`]|Arrow ?keys?|Page ?(Up|Down))$/i

/** True when a parenthesised tail reads as a key combination: "Ctrl+Shift+Z", "R", "Ctrl+S"; false for prose like "drag to move". */
export function looksLikeKeys(text: string): boolean {
  const parts = text.trim().split(/\s*\+\s*(?=.)/)
  return parts.length > 0 && parts.length <= 4 && parts.every((part) => KEY_PART.test(part))
}

export function parseChromeTip(title: string): ChromeTip {
  const text = title.trim().replace(/\s+/g, ' ')
  const match = /^(.*\S)\s*\(([^()]{1,24})\)$/.exec(text)
  if (match) {
    // Shared tablet/desktop titles say "(Ctrl+O on a computer)"; on the desktop tooltip that qualifier is noise.
    const options = match[2].replace(/\s+on a (computer|keyboard)$/i, '').split(/\s*(?:,|\bor\b)\s*/).filter(Boolean)
    if (options.length > 0 && options.length <= 2 && options.every(looksLikeKeys)) return { name: match[1], keys: options.map((key) => key.replace(/\s*\+\s*/g, '+')) }
  }
  return { name: text, keys: [] }
}
