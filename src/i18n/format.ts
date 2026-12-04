import { t } from '.';

/** Replaces `{name}` placeholders: formatMessage('Знайдено {count}', { count: 3 }). */
export function formatMessage(template: string, values: Readonly<Record<string, string | number>>) {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in values ? String(values[name]) : placeholder,
  );
}

export interface PluralForms {
  one: string;
  few: string;
  many: string;
  other: string;
}

const pluralRules = new Map<string, Intl.PluralRules>();

/** Picks the Ukrainian plural form for `count` and fills `{count}`: 1 варіант, 3 варіанти, 5 варіантів. */
export function formatCount(count: number, forms: PluralForms): string {
  let rules = pluralRules.get(t.locale);
  if (!rules) {
    rules = new Intl.PluralRules(t.locale);
    pluralRules.set(t.locale, rules);
  }
  const category = rules.select(count);
  const template =
    category === 'one' || category === 'few' || category === 'many' ? forms[category] : forms.other;
  return formatMessage(template, { count });
}
