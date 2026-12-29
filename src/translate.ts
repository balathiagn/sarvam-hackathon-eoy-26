import type { Lang } from './model'
const sources = import.meta.glob<Record<string, string>>('./interface/*.json', {
  import: 'default',
})
let dictionary: Record<string, string> | undefined
let revision = 0
export async function setInterface(code: Lang) {
  const id = ++revision
  const values =
    code === 'en' ? undefined : await sources['./interface/' + code + '.json']()
  if (id !== revision) return false
  dictionary = values
  document.documentElement.lang = code
  return true
}
// Only used on interface text. Source wording and users' answers retain their original language.
export function tr(value: string) {
  if (!value || !dictionary) return value
  const normalized = value.trim().replace(/\s+/g, ' ')
  if (Object.hasOwn(dictionary, normalized))
    return (
      value.slice(0, value.length - value.trimStart().length) +
      dictionary[normalized] +
      value.slice(value.trimEnd().length)
    )
  return value
}
