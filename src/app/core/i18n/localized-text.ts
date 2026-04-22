export type AppLang = 'tr' | 'en' | 'de' | 'ru';

export type LocalizedText = string | { tr?: string; en?: string; de?: string; ru?: string };

function normalizeLang(value: any): AppLang | null {
  const v = String(value || '').toLowerCase();
  if (v === 'tr' || v.startsWith('tr-')) return 'tr';
  if (v === 'de' || v.startsWith('de-')) return 'de';
  if (v === 'en' || v.startsWith('en-')) return 'en';
  if (v === 'ru' || v.startsWith('ru-')) return 'ru';
  return null;
}

export function detectAppLang(): AppLang {
  try {
    const current = normalizeLang(localStorage.getItem('app_lang'));
    if (current) return current;
    const saved = normalizeLang(localStorage.getItem('APP_LANG'));
    if (saved) return saved;
  } catch {
    // ignore
  }

  const nav = normalizeLang((globalThis as any)?.navigator?.language);
  return nav || 'en';
}

export function resolveLocalizedText(value: LocalizedText | any, lang: AppLang): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;

  const v: any = value;
  const byLang = String(v?.[lang] || '').trim();
  if (byLang) return byLang;

  const fallbackOrder: AppLang[] =
    lang === 'de' ? ['tr', 'en'] :
    lang === 'ru' ? ['tr', 'en', 'de'] :
    lang === 'en' ? ['tr', 'de'] :
    ['en', 'de', 'ru'];

  for (const code of fallbackOrder) {
    const localized = String(v?.[code] || '').trim();
    if (localized) return localized;
  }

  return '';
}
