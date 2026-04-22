import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { detectAppLang, resolveLocalizedText, type LocalizedText, type AppLang } from '../core/i18n/localized-text';

@Component({
  selector: 'app-tour-detail',
  templateUrl: './tour-detail.page.html',
  styleUrls: ['./tour-detail.page.scss'],
  standalone: false,
})
export class TourDetailPage {
  loading = false;
  error = '';
  code = '';
  item: any = null;

  private apiBase = getApiBaseUrl();

  private readonly labels: Record<string, Record<AppLang, string>> = {
    title: { tr: 'Turunuz', en: 'Your Tour', de: 'Ihre Tour', ru: '??? ???' },
    loading: { tr: 'Yukleniyor...', en: 'Loading...', de: 'Wird geladen...', ru: '????????...' },
    code: { tr: 'Kod', en: 'Code', de: 'Code', ru: '???' },
    totalDuration: { tr: 'Toplam sure', en: 'Total duration', de: 'Gesamtdauer', ru: '????? ????????????' },
    reserve: { tr: 'REZERVASYON YAP', en: 'MAKE RESERVATION', de: 'RESERVIEREN', ru: '?????????????' },
    loadFail: { tr: 'Tur yuklenemedi.', en: 'Tour could not be loaded.', de: 'Tour konnte nicht geladen werden.', ru: '?? ??????? ????????? ???.' },
  };

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {
    this.route.paramMap.subscribe((p) => {
      this.code = p.get('code') || '';
      this.load();
    });
  }

  t(v: LocalizedText | any) {
    return resolveLocalizedText(v, this.currentLang());
  }

  ui(key: string) {
    return this.labels[key]?.[this.currentLang()] || this.labels[key]?.tr || '';
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  async load() {
    if (!this.code) return;
    this.loading = true;
    this.error = '';
    this.item = null;
    try {
      const params = new HttpParams().set('lang', this.currentLang());
      const resp: any = await firstValueFrom(this.http.get(`${this.apiBase}/tours/${encodeURIComponent(this.code)}`, { params }));
      this.item = resp?.data?.item || null;
    } catch (err: any) {
      this.error = err?.error?.error?.message || this.ui('loadFail');
    } finally {
      this.loading = false;
    }
  }

  formatDuration(mins: number) {
    const m = Math.max(0, Number(mins || 0));
    if (m < 60) return `${m} dk`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h} sa ${r} dk` : `${h} sa`;
  }

  openReservation() {
    if (!this.code) return;
    this.router.navigate(['/reservation', 'tour', this.code]);
  }

  private currentLang(): AppLang {
    return detectAppLang();
  }
}
