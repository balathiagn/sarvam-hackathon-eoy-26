import { test, expect } from 'vitest'
import keys from './interface/labels.json'
import locales from './locales.json'
const dictionaries = import.meta.glob<Record<string, string>>(
  './interface/*.json',
  { eager: true, import: 'default' },
)
for (const code of Object.keys(locales).filter((x) => x !== 'en'))
  test('interface coverage in ' + code, () => {
    const d = dictionaries['./interface/' + code + '.json']
    expect(keys.filter((k) => !d[k]?.trim())).toEqual([])
    expect(d.Home).not.toBe('Home')
    expect(d['Upload agreement']).not.toBe('Upload agreement')
  })
