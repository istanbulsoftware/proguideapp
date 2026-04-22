import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { FavoritesService } from '../core/favorites/favorites.service';
import { AuthService } from '../core/auth/auth.service';
import { detectAppLang, resolveLocalizedText, type AppLang } from '../core/i18n/localized-text';

type RatingDist = Record<number, number>;

@Component({
  selector: 'app-activity-detail',
  templateUrl: './activity-detail.page.html',
  styleUrls: ['./activity-detail.page.scss'],
  standalone: false,
})
export class ActivityDetailPage {
  loading = false;
  error = '';
  backUrl = '/activities';

  slug = '';
  item: any = null;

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
    loadFail: {
      tr: 'Aktivite yuklenemedi.',
      en: 'Activity could not be loaded.',
      de: 'Aktivitaet konnte nicht geladen werden.',
      ru: 'Не удалось загрузить активность.',
    },
    activity: { tr: 'Aktivite', en: 'Activity', de: 'Aktivitaet', ru: 'Активность' },
    city: { tr: 'Sehir', en: 'City', de: 'Stadt', ru: 'Город' },
    comments: { tr: 'yorum', en: 'comments', de: 'Kommentare', ru: 'комментариев' },
    visits: { tr: 'ziyaret', en: 'visits', de: 'Besuche', ru: 'посещений' },
    tourDetails: { tr: 'Tur detaylari', en: 'Tour details', de: 'Tourdetails', ru: 'Детали тура' },
    hide: { tr: 'Gizle', en: 'Hide', de: 'Ausblenden', ru: 'Скрыть' },
    showAll: { tr: 'Tamamini Goster', en: 'Show Full Text', de: 'Alles anzeigen', ru: 'Показать полностью' },
    videoInfo: { tr: 'Video Bilgisi', en: 'Video Information', de: 'Videoinformation', ru: 'Информация о видео' },
    watchNow: { tr: 'SIMDI IZLE', en: 'WATCH NOW', de: 'JETZT ANSEHEN', ru: 'СМОТРЕТЬ' },
    tourTime: { tr: 'Tur zamani', en: 'Tour duration', de: 'Tourdauer', ru: 'Время тура' },
    tourDays: { tr: 'Tur gunleri', en: 'Tour days', de: 'Tourtage', ru: 'Дни тура' },
    guideServices: { tr: 'Rehber hizmetleri', en: 'Guide services', de: 'Reiseleiterdienste', ru: 'Услуги гида' },
    hotelTransfer: { tr: 'Otelden transfer', en: 'Hotel transfer', de: 'Hoteltransfer', ru: 'Трансфер из отеля' },
    payment: { tr: 'Odeme', en: 'Payment', de: 'Zahlung', ru: 'Оплата' },
    meals: { tr: 'Beslenme', en: 'Meals', de: 'Verpflegung', ru: 'Питание' },
    tourPrice: { tr: 'Tur fiyati:', en: 'Tour price:', de: 'Tourpreis:', ru: 'Цена тура:' },
    program: { tr: 'Tur programi', en: 'Tour program', de: 'Tourprogramm', ru: 'Программа тура' },
    noProgram: {
      tr: 'Program bilgisi bulunamadi.',
      en: 'Program information not found.',
      de: 'Keine Programminformation gefunden.',
      ru: 'Информация о программе отсутствует.',
    },
    includesTitle: { tr: 'Fiyata neler dahil?', en: "What's included?", de: 'Was ist inklusive?', ru: 'Что включено?' },
    noIncludes: {
      tr: 'Dahil olanlar belirtilmemis.',
      en: 'Included items are not specified.',
      de: 'Inklusive Leistungen wurden nicht angegeben.',
      ru: 'Включенные услуги не указаны.',
    },
    shortInfo: { tr: 'Kisa bilgi', en: 'Short info', de: 'Kurze Info', ru: 'Краткая информация' },
    noInfo: { tr: 'Bilgi bulunamadi.', en: 'No information found.', de: 'Keine Information gefunden.', ru: 'Информация не найдена.' },
    tapToRate: { tr: 'Puanlamak icin Dokunun', en: 'Tap to Rate', de: 'Zum Bewerten tippen', ru: 'Нажмите, чтобы оценить' },
    writeComment: { tr: 'Yorum Yaz', en: 'Write Comment', de: 'Kommentar schreiben', ru: 'Оставить отзыв' },
    reviews: { tr: 'Yorumlar', en: 'Reviews', de: 'Bewertungen', ru: 'Отзывы' },
    ratingDistribution: { tr: 'Puan Dagilimi', en: 'Rating Distribution', de: 'Bewertungsverteilung', ru: 'Распределение оценок' },
    whatOthersSay: { tr: 'Diger Kullanici Yorumlari', en: 'What others say', de: 'Was andere sagen', ru: 'Что говорят другие' },
    guest: { tr: 'Misafir', en: 'Guest', de: 'Gast', ru: 'Гость' },
    noComments: { tr: 'Henuz yorum yok.', en: 'No comments yet.', de: 'Noch keine Kommentare.', ru: 'Пока нет отзывов.' },
    recommended: { tr: 'ONERILENLER', en: 'RECOMMENDED', de: 'EMPFOHLEN', ru: 'РЕКОМЕНДУЕМ' },
    reserve: { tr: 'REZERVASYON YAP', en: 'MAKE RESERVATION', de: 'RESERVIEREN', ru: 'ЗАБРОНИРОВАТЬ' },
    off: { tr: 'Indirim', en: 'Off', de: 'Rabatt', ru: 'Скидка' },
    dist5: { tr: 'Mukemmel', en: 'Excellent', de: 'Ausgezeichnet', ru: 'Отлично' },
    dist4: { tr: 'Cok Iyi', en: 'Very Good', de: 'Sehr Gut', ru: 'Очень хорошо' },
    dist3: { tr: 'Orta', en: 'Average', de: 'Durchschnitt', ru: 'Средне' },
    dist2: { tr: 'Dusuk', en: 'Below Average', de: 'Unter Durchschnitt', ru: 'Ниже среднего' },
    dist1: { tr: 'Zayif', en: 'Poor', de: 'Schwach', ru: 'Слабо' },
    loginForFav: {
      tr: 'Favorilere eklemek icin giris yapmalisiniz.',
      en: 'Please sign in to add favorites.',
      de: 'Bitte anmelden, um Favoriten hinzuzufuegen.',
      ru: 'Войдите, чтобы добавить в избранное.',
    },
    favFailed: {
      tr: 'Favori islemi basarisiz.',
      en: 'Favorite action failed.',
      de: 'Favoriten-Aktion fehlgeschlagen.',
      ru: 'Не удалось выполнить действие с избранным.',
    },
    descPlaceholder: {
      tr: 'Aciklama henuz eklenmedi. Bu aktiviteyle ilgili detaylar yakinda paylasilacak.',
      en: 'Description has not been added yet. Details about this activity will be shared soon.',
      de: 'Beschreibung wurde noch nicht hinzugefuegt. Details zu dieser Aktivitaet folgen bald.',
      ru: 'Описание пока не добавлено. Подробности об этой активности будут опубликованы позже.',
    },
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
    this.http.get(`${this.apiBase}/activities/${encodeURIComponent(this.slug)}`, { params }).subscribe({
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
    const params = new HttpParams().set('page', '1').set('limit', '50').set('lang', this.currentLang());

    this.http.get(`${this.apiBase}/activities/${encodeURIComponent(this.slug)}/reviews`, { params }).subscribe({
      next: (resp: any) => {
        this.reviews = resp?.data?.items || [];
        this.reviewsLoading = false;

        const ratingAvg = Number(resp?.data?.ratingAvg ?? this.item?.ratingAvg ?? 0) || 0;
        const ratingCount = Number(resp?.data?.ratingCount ?? this.item?.ratingCount ?? 0) || 0;
        if (this.item) {
          this.item.ratingAvg = ratingAvg;
          this.item.ratingCount = ratingCount;
        }

        this.computeDist();
      },
      error: () => {
        this.reviewsLoading = false;
      },
    });
  }

  loadRecommended() {
    const city = (this.item?.city || '').trim();
    if (!city) return;
    this.recommendedLoading = true;

    const params = new HttpParams().set('page', '1').set('limit', '8').set('city', city).set('lang', this.currentLang());
    this.http.get(`${this.apiBase}/activities`, { params }).subscribe({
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
    return Math.max(
      1,
      this.ratingDist[1] || 0,
      this.ratingDist[2] || 0,
      this.ratingDist[3] || 0,
      this.ratingDist[4] || 0,
      this.ratingDist[5] || 0,
    );
  }

  percent(stars: number) {
    const max = this.distMax();
    return Math.round(((this.ratingDist[stars] || 0) / max) * 100);
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  toggleDesc() {
    this.descExpanded = !this.descExpanded;
  }

  descSource() {
    return this.text(this.item?.description) || this.text(this.item?.shortDesc) || '';
  }

  descCanToggle() {
    const plain = this.stripHtml(this.descSource() || this.placeholderDesc());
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

  placeholderDesc() {
    return this.ui('descPlaceholder');
  }

  starIcons(avg: number) {
    const n = Math.max(0, Math.min(5, Math.round(avg || 0)));
    return Array.from({ length: 5 }).map((_, i) => (i < n ? 'star' : 'star-outline'));
  }

  currencyLabel(c?: string) {
    const cur = (c || 'EUR').toUpperCase();
    if (cur === 'TRY') return '₺';
    if (cur === 'USD') return '$';
    return 'EUR';
  }

  formatMoney(value: any) {
    const n = Number(value || 0);
    if (!Number.isFinite(n) || n <= 0) return '—';
    return String(Math.round(n));
  }

  daysText(days?: any[]) {
    const list = Array.isArray(days) ? days.filter(Boolean).map((x) => String(x).trim()).filter(Boolean) : [];
    return list.length ? list.join(', ') : '—';
  }

  languagesText(langs?: any[]) {
    const list = Array.isArray(langs) ? langs.filter(Boolean).map((x) => String(x).trim()).filter(Boolean) : [];
    return list.length ? list.join(', ') : '—';
  }

  openLink(url?: string) {
    if (!url) return;
    window.open(url, '_blank');
  }

  openVideo() {
    const url = String(this.item?.videoUrl || '').trim();
    if (!url) return;
    this.openLink(url);
  }

  initials(name?: string) {
    const n = String(name || '').trim();
    if (!n) return 'PG';
    const parts = n.split(/\s+/).filter(Boolean);
    const a = (parts[0] || '').slice(0, 1);
    const b = (parts[1] || '').slice(0, 1);
    return (a + b).toUpperCase();
  }

  formatDate(d: any) {
    const dt = d ? new Date(d) : null;
    if (!dt || Number.isNaN(dt.getTime())) return '';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  discountPercent(it: any) {
    const oldP = Number(it?.priceOld || 0);
    const nowP = Number(it?.priceFrom || 0);
    if (!Number.isFinite(oldP) || !Number.isFinite(nowP) || oldP <= 0 || nowP <= 0) return 0;
    if (nowP >= oldP) return 0;
    return Math.max(0, Math.min(99, Math.round(((oldP - nowP) / oldP) * 100)));
  }

  openReservation() {
    if (!this.slug) return;
    this.router.navigate(['/reservation', 'activity', this.slug]);
  }

  text(value: any) {
    return resolveLocalizedText(value, this.currentLang()) || String(value || '').trim();
  }

  private currentLang() {
    return detectAppLang();
  }

  ui(key: string) {
    const lang = this.currentLang();
    return this.labels[key]?.[lang] || this.labels[key]?.en || key;
  }

  distLabel(stars: number) {
    return this.ui(`dist${stars}`);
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
      window.alert(this.ui('loginForFav'));
      this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }

    if (this.item?.__favLoading) return;
    const prev = !!this.item?.isFavorite;
    this.item.__favLoading = true;
    this.item.isFavorite = !prev;
    try {
      const data = await this.favorites.toggle('activity', slug);
      this.item.isFavorite = !!data?.isFavorite;
    } catch (e: any) {
      this.item.isFavorite = prev;
      const msg = e?.error?.error?.message || this.ui('favFailed');
      window.alert(msg);
    } finally {
      this.item.__favLoading = false;
    }
  }
}
