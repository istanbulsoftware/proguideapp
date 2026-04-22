import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

type AppLang = 'tr' | 'en' | 'de' | 'ru';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly storageKey = 'app_lang';
  private readonly supported: AppLang[] = ['tr', 'en', 'de', 'ru'];
  private readonly fallback: AppLang = 'en';

  constructor(private translate: TranslateService) {}

  init() {
    this.translate.addLangs(this.supported);
    this.translate.setDefaultLang(this.fallback);
    this.translate.use(this.resolveInitialLang());
  }

  getCurrentLang(): AppLang {
    const current = this.normalizeLang(this.translate.currentLang || this.translate.defaultLang || this.fallback);
    return current || this.fallback;
  }

  async setLang(lang: string): Promise<AppLang> {
    const safe = this.normalizeLang(lang) || this.fallback;
    await firstValueFrom(this.translate.use(safe));
    localStorage.setItem(this.storageKey, safe);
    return safe;
  }

  private resolveInitialLang(): AppLang {
    const storedRaw = String(localStorage.getItem(this.storageKey) || '').trim();
    const stored = this.normalizeLang(storedRaw);
    if (stored) return stored;

    if (storedRaw) {
      localStorage.removeItem(this.storageKey);
    }

    const browser = this.normalizeLang(this.translate.getBrowserLang() || '');
    if (browser) return browser;
    return this.fallback;
  }

  private isSupported(lang: string): boolean {
    return this.supported.includes(lang as AppLang);
  }

  private normalizeLang(lang: string): AppLang | null {
    const value = String(lang || '').trim().toLowerCase();
    if (value === 'tr' || value.startsWith('tr-')) return 'tr';
    if (value === 'en' || value.startsWith('en-')) return 'en';
    if (value === 'de' || value.startsWith('de-')) return 'de';
    if (value === 'ru' || value.startsWith('ru-')) return 'ru';
    return null;
  }
}
