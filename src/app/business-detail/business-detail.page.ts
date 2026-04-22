import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { FavoritesService } from '../core/favorites/favorites.service';
import { AuthService } from '../core/auth/auth.service';
import { detectAppLang, resolveLocalizedText, type AppLang } from '../core/i18n/localized-text';

type RatingDist = Record<number, number>;

@Component({
  selector: 'app-business-detail',
  templateUrl: './business-detail.page.html',
  styleUrls: ['./business-detail.page.scss'],
  standalone: false,
})
export class BusinessDetailPage {
  loading = false;
  error = '';
  backUrl = '/tabs/home';

  slug = '';
  item: any = null;

  tab: 'details' | 'comments' = 'details';
  descExpanded = false;

  reviewsLoading = false;
  reviews: any[] = [];
  ratingDist: RatingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  distRows = [
    { stars: 5, count: 0 },
    { stars: 4, count: 0 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ];

  recommendedLoading = false;
  recommended: any[] = [];
  gallery: string[] = [];
  lightboxOpen = false;
  lightboxIndex = 0;
  lightboxScale = 1;
  private pinchStartDistance = 0;
  private pinchStartScale = 1;
  private swipeStartX = 0;
  private swipeStartY = 0;
  private swipeTracking = false;

  private apiBase = getApiBaseUrl();
  private readonly labels: Record<string, Record<AppLang, string>> = {
    loading: { tr: 'Yukleniyor...', en: 'Loading...', de: 'Wird geladen...', ru: 'Загрузка...' },
    loadFail: { tr: 'Isletme yuklenemedi.', en: 'Business could not be loaded.', de: 'Geschaeft konnte nicht geladen werden.', ru: 'Не удалось загрузить бизнес.' },
    business: { tr: 'Isletme', en: 'Business', de: 'Geschaeft', ru: 'Бизнес' },
    comments: { tr: 'yorum', en: 'comments', de: 'Kommentare', ru: 'комментариев' },
    visits: { tr: 'ziyaret', en: 'visits', de: 'Besuche', ru: 'посещений' },
    detailInfo: { tr: 'Detay Bilgileri', en: 'Detail Information', de: 'Detailinformationen', ru: 'Подробная информация' },
    hide: { tr: 'Gizle', en: 'Hide', de: 'Ausblenden', ru: 'Скрыть' },
    showAll: { tr: 'Tamamini Goster', en: 'Show Full Text', de: 'Alles anzeigen', ru: 'Показать полностью' },
    pickupDropoff: { tr: 'Alis/Birakis', en: 'Pickup/Dropoff', de: 'Abholung/Rueckgabe', ru: 'Трансфер' },
    pickupDefaultFree: {
      tr: 'Ulasimi ucretsiz sekilde biz yonetelim!',
      en: 'Let us handle transportation for free!',
      de: 'Wir uebernehmen den Transport kostenlos!',
      ru: 'Мы организуем трансфер бесплатно!',
    },
    pickupDefaultMissing: {
      tr: 'Alis/Birakis bilgisi bulunamadi.',
      en: 'Pickup/Dropoff information is unavailable.',
      de: 'Keine Informationen zur Abholung/Rueckgabe vorhanden.',
      ru: 'Информация о трансфере недоступна.',
    },
    free: { tr: 'Ucretsiz', en: 'Free', de: 'Kostenlos', ru: 'Бесплатно' },
    photos: { tr: 'Fotograflar', en: 'Photos', de: 'Fotos', ru: 'Фото' },
    rateTap: { tr: 'Puanlamak icin Dokunun', en: 'Tap to Rate', de: 'Zum Bewerten tippen', ru: 'Нажмите, чтобы оценить' },
    writeComment: { tr: 'Yorum Yaz', en: 'Write Comment', de: 'Kommentar schreiben', ru: 'Оставить отзыв' },
    reviews: { tr: 'Yorumlar', en: 'Reviews', de: 'Bewertungen', ru: 'Отзывы' },
    ratingDist: { tr: 'Puan Dagilimi', en: 'Rating Distribution', de: 'Bewertungsverteilung', ru: 'Распределение оценок' },
    whatOthersSay: { tr: 'Diger Kullanici Yorumlari', en: 'What Others Say', de: 'Was andere sagen', ru: 'Что говорят другие' },
    guest: { tr: 'Misafir', en: 'Guest', de: 'Gast', ru: 'Гость' },
    noComments: { tr: 'Henuz yorum yok.', en: 'No comments yet.', de: 'Noch keine Kommentare.', ru: 'Пока нет отзывов.' },
    recommended: { tr: 'ONERILENLER', en: 'RECOMMENDED', de: 'EMPFOHLEN', ru: 'РЕКОМЕНДУЕМ' },
    reserve: { tr: 'REZERVASYON YAP', en: 'MAKE RESERVATION', de: 'RESERVIEREN', ru: 'ЗАБРОНИРОВАТЬ' },
    dist5: { tr: 'Mukemmel', en: 'Excellent', de: 'Ausgezeichnet', ru: 'Отлично' },
    dist4: { tr: 'Cok Iyi', en: 'Very Good', de: 'Sehr Gut', ru: 'Очень хорошо' },
    dist3: { tr: 'Orta', en: 'Average', de: 'Durchschnitt', ru: 'Средне' },
    dist2: { tr: 'Dusuk', en: 'Below Average', de: 'Unter Durchschnitt', ru: 'Ниже среднего' },
    dist1: { tr: 'Zayif', en: 'Poor', de: 'Schwach', ru: 'Слабо' },
  };

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router,
    private favorites: FavoritesService,
    private auth: AuthService,
  ) {
    this.route.paramMap.subscribe((p) => {
      const h = (history.state || {}) as any;
      const fromState = String(h?.backUrl || '').trim();
      if (fromState) this.backUrl = fromState;
      this.slug = p.get('slug') || '';
      this.load();
    });
  }

  load() {
    if (!this.slug) return;
    this.loading = true;
    this.error = '';
    this.item = null;
    this.reviews = [];
    this.recommended = [];
    this.gallery = [];

    const params = new HttpParams().set('lang', this.currentLang());
    this.http.get(`${this.apiBase}/businesses/${encodeURIComponent(this.slug)}`, { params }).subscribe({
      next: (resp: any) => {
        this.item = resp?.data?.item || null;
        this.gallery = this.buildGallery(this.item);
        this.loading = false;
        this.loadReviews();
        this.loadRecommended();
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error?.message || this.ui('loadFail');
      },
    });
  }

  loadReviews() {
    if (!this.slug) return;
    this.reviewsLoading = true;
    let params = new HttpParams().set('page', '1').set('limit', '50').set('lang', this.currentLang());

    this.http
      .get(`${this.apiBase}/businesses/${encodeURIComponent(this.slug)}/reviews`, { params })
      .subscribe({
        next: (resp: any) => {
          this.reviews = resp?.data?.items || [];
          this.reviewsLoading = false;
          this.computeDist();
        },
        error: () => {
          this.reviewsLoading = false;
        },
      });
  }

  loadRecommended() {
    const city = (this.item?.city || '').trim();
    const type = (this.item?.type || '').trim();
    if (!city && !type) return;

    this.recommendedLoading = true;
    let params = new HttpParams().set('page', '1').set('limit', '8').set('lang', this.currentLang());
    if (city) params = params.set('city', city);
    if (type) params = params.set('type', type);

    this.http.get(`${this.apiBase}/businesses`, { params }).subscribe({
      next: (resp: any) => {
        const list = (resp?.data?.items || []).filter((x: any) => x?.slug !== this.slug);
        this.recommended = list.slice(0, 4);
        this.recommendedLoading = false;
      },
      error: () => {
        this.recommendedLoading = false;
      },
    });
  }

  computeDist() {
    const dist: RatingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of this.reviews) {
      const n = Number(r?.rating || 0);
      if (n >= 1 && n <= 5) dist[n] = (dist[n] || 0) + 1;
    }
    this.ratingDist = dist;
    this.distRows = this.distRows.map((x) => ({ ...x, count: dist[x.stars] || 0 }));
  }

  distMax() {
    return Math.max(1, this.ratingDist[1] || 0, this.ratingDist[2] || 0, this.ratingDist[3] || 0, this.ratingDist[4] || 0, this.ratingDist[5] || 0);
  }

  percent(stars: number) {
    const max = this.distMax();
    return Math.round(((this.ratingDist[stars] || 0) / max) * 100);
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  starText(avg: number) {
    const n = Math.max(0, Math.min(5, Math.round(avg || 0)));
    const full = '\u2605'.repeat(n);
    const empty = '\u2606'.repeat(5 - n);
    return full + empty;
  }

  toggleTab(t: 'details' | 'comments') {
    this.tab = t;
  }

  goBack() {
    history.back();
  }

  text(value: any) {
    return resolveLocalizedText(value, this.currentLang()) || String(value || '').trim();
  }

  textFrom(item: any, field: string) {
    const lang = this.currentLang();
    const fromTranslations = resolveLocalizedText(item?.translations?.[lang]?.[field], lang);
    if (fromTranslations) return fromTranslations;

    const suffix =
      lang === 'tr' ? 'Tr' :
      lang === 'en' ? 'En' :
      lang === 'de' ? 'De' :
      'Ru';
    const altKey = `${field}${suffix}`;
    const fromSuffixed = String(item?.[altKey] || '').trim();
    if (fromSuffixed) return fromSuffixed;

    return resolveLocalizedText(item?.[field], lang) || String(item?.[field] || '').trim();
  }

  ui(key: string) {
    return this.labels[key]?.[this.currentLang()] || this.labels[key]?.tr || '';
  }

  distLabel(stars: number) {
    return this.ui(`dist${stars}`);
  }

  private currentLang() {
    return detectAppLang();
  }

  openLink(url?: string) {
    if (!url) return;
    window.open(url, '_blank');
  }

  socialUrl(key: 'facebook' | 'instagram' | 'whatsapp' | 'website'): string {
    const links = this.item?.socialLinks || {};
    const raw = String(links?.[key] || '').trim();
    if (!raw) return '';

    if (/^https?:\/\//i.test(raw) || /^mailto:/i.test(raw) || /^tel:/i.test(raw)) return raw;

    if (key === 'whatsapp') {
      const digits = raw.replace(/[^\d]/g, '');
      if (digits.length >= 8) return `https://wa.me/${digits}`;
    }

    return `https://${raw.replace(/^\/+/, '')}`;
  }

  openSocial(key: 'facebook' | 'instagram' | 'whatsapp' | 'website') {
    const url = this.socialUrl(key);
    if (!url) return;
    this.openLink(url);
  }

  formatDate(d: any) {
    const dt = d ? new Date(d) : null;
    if (!dt || Number.isNaN(dt.getTime())) return '';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  initials(name?: string) {
    const n = String(name || '').trim();
    if (!n) return 'PG';
    const parts = n.split(/\s+/).filter(Boolean);
    const a = (parts[0] || '').slice(0, 1);
    const b = (parts[1] || '').slice(0, 1);
    return (a + b).toUpperCase();
  }
  starIcons(avg: number) {
    const n = Math.max(0, Math.min(5, Math.round(avg || 0)));
    return Array.from({ length: 5 }).map((_, i) => (i < n ? 'star' : 'star-outline'));
  }

  toggleDesc() {
    this.descExpanded = !this.descExpanded;
  }

  descSource() {
    return this.textFrom(this.item, 'description') || this.textFrom(this.item, 'shortDesc') || '';
  }

  descCanToggle() {
    const plain = this.stripHtml(this.descSource());
    return plain.length > 220;
  }

  toRichHtml(value: any, fallback = '') {
    const raw = String(value || '').trim() || String(fallback || '').trim();
    if (!raw) return '';
    if (/<[a-z][\s\S]*>/i.test(raw)) return raw;
    return this.escapeHtml(raw).replace(/\n/g, '<br />');
  }

  private buildGallery(item: any) {
    const list = Array.isArray(item?.gallery) ? item.gallery : [];
    const out: string[] = [];
    for (const p of list) {
      const url = this.photoUrl(p);
      if (url) out.push(url);
    }
    return out;
  }

  photoUrl(value: any) {
    if (!value) return '';
    if (typeof value === 'string') return this.resolveUrl(value);
    const raw = value?.url || value?.path || value?.imageUrl || value?.src || '';
    return raw ? this.resolveUrl(raw) : '';
  }

  openGallery(index: number) {
    if (!this.gallery.length) return;
    this.lightboxIndex = Math.min(Math.max(0, index), this.gallery.length - 1);
    this.lightboxScale = 1;
    this.lightboxOpen = true;
  }

  closeGallery() {
    this.lightboxOpen = false;
    this.lightboxScale = 1;
  }

  prevGalleryImage(ev?: Event) {
    ev?.stopPropagation();
    if (!this.gallery.length) return;
    this.lightboxIndex = (this.lightboxIndex - 1 + this.gallery.length) % this.gallery.length;
    this.lightboxScale = 1;
  }

  nextGalleryImage(ev?: Event) {
    ev?.stopPropagation();
    if (!this.gallery.length) return;
    this.lightboxIndex = (this.lightboxIndex + 1) % this.gallery.length;
    this.lightboxScale = 1;
  }

  onLightboxWheel(ev: WheelEvent) {
    ev.preventDefault();
    const delta = ev.deltaY > 0 ? -0.2 : 0.2;
    this.lightboxScale = this.clampScale(this.lightboxScale + delta);
  }

  onLightboxTouchStart(ev: TouchEvent) {
    if (ev.touches.length === 1) {
      this.swipeStartX = ev.touches[0].clientX;
      this.swipeStartY = ev.touches[0].clientY;
      this.swipeTracking = true;
      return;
    }
    if (ev.touches.length !== 2) return;
    this.swipeTracking = false;
    this.pinchStartDistance = this.touchDistance(ev.touches[0], ev.touches[1]);
    this.pinchStartScale = this.lightboxScale;
  }

  onLightboxTouchMove(ev: TouchEvent) {
    if (ev.touches.length === 1) {
      if (!this.swipeTracking || this.lightboxScale > 1.01) return;
      const dx = ev.touches[0].clientX - this.swipeStartX;
      const dy = ev.touches[0].clientY - this.swipeStartY;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 12) {
        ev.preventDefault();
      }
      return;
    }
    if (ev.touches.length !== 2) return;
    const dist = this.touchDistance(ev.touches[0], ev.touches[1]);
    if (!this.pinchStartDistance) return;
    const ratio = dist / this.pinchStartDistance;
    this.lightboxScale = this.clampScale(this.pinchStartScale * ratio);
    ev.preventDefault();
  }

  onLightboxTouchEnd(ev: TouchEvent) {
    if (this.swipeTracking && this.lightboxScale <= 1.01) {
      const touch = ev.changedTouches?.[0];
      if (touch) {
        const dx = touch.clientX - this.swipeStartX;
        const dy = touch.clientY - this.swipeStartY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) this.nextGalleryImage();
          else this.prevGalleryImage();
        }
      }
    }
    this.swipeTracking = false;
    this.pinchStartDistance = 0;
    this.pinchStartScale = this.lightboxScale;
  }

  resetLightboxZoom(ev?: Event) {
    ev?.stopPropagation();
    this.lightboxScale = 1;
  }

  private touchDistance(a: Touch, b: Touch) {
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
  }

  private clampScale(value: number) {
    return Math.min(4, Math.max(1, Number(value) || 1));
  }

  openReservation() {
    if (!this.slug) return;
    this.router.navigate(['/reservation', 'business', this.slug]);
  }

  favoriteIcon() {
    return this.item?.isFavorite ? 'heart' : 'heart-outline';
  }

  private stripHtml(value: string) {
    return String(value || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private escapeHtml(value: string) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async toggleFavorite() {
    const slug = String(this.item?.slug || this.slug || '').trim();
    if (!slug) return;

    if (!this.auth.getToken()) {
      window.alert('Favorilere eklemek için giriş yapmalısınız.');
      this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }

    if (this.item?.__favLoading) return;
    const prev = !!this.item?.isFavorite;
    this.item.__favLoading = true;
    this.item.isFavorite = !prev;
    try {
      const data = await this.favorites.toggle('business', slug);
      this.item.isFavorite = !!data?.isFavorite;
    } catch (e: any) {
      this.item.isFavorite = prev;
      const msg = e?.error?.error?.message || 'Favori işlemi başarısız.';
      window.alert(msg);
    } finally {
      this.item.__favLoading = false;
    }
  }


}


