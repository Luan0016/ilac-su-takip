import en from '../src/i18n/en.json';
import tr from '../src/i18n/tr.json';

// Every key must exist in both languages. Plural variants (_one/_other) count as their base key.
const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k.replace(/_(one|other)$/, '')}`],
  );

it('en.json and tr.json have the same keys', () => {
  const a = [...new Set(keys(tr))].sort();
  const b = [...new Set(keys(en))].sort();
  expect(b.filter((k) => !a.includes(k))).toEqual([]);
  expect(a.filter((k) => !b.includes(k))).toEqual([]);
});
