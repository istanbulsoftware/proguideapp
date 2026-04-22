import { AfterViewInit, Component, ElementRef, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { FavoritesService } from '../core/favorites/favorites.service';
import { AuthService } from '../core/auth/auth.service';
import { detectAppLang, resolveLocalizedText, type AppLang } from '../core/i18n/localized-text';

type TypeOption = {
  value: string;
  labels: Record<AppLang, string>;
};

@Component({
  selector: 'app-business-list',
  templateUrl: './business-list.page.html',
  styleUrls: ['./business-list.page.scss'],
  standalone: false,
})
export class BusinessListPage implements AfterViewInit {
  city = '';
  town = '';
  type = '';
  page = 1;
  limit = 10;
  total = 0;
  loading = false;
  items: any[] = [];

  private apiBase = getApiBaseUrl();

  readonly typeOptions: TypeOption[] = [
    { value: '', labels: { tr: 'Tümü', en: 'All', de: 'Alle', ru: 'Все' } },
    { value: 'Restoran', labels: { tr: 'Restoran', en: 'Restaurant', de: 'Restaurant', ru: 'Ресторан' } },
    { value: 'Sağlık', labels: { tr: 'Sağlık', en: 'Health', de: 'Gesundheit', ru: 'Здоровье' } },
    { value: 'Gece Kulübü', labels: { tr: 'Gece Kulübü', en: 'Night Club', de: 'Nachtclub', ru: 'Ночной клуб' } },
    { value: 'Beach', labels: { tr: 'Beach', en: 'Beach', de: 'Strand', ru: 'Пляж' } },
    { value: 'Cafe', labels: { tr: 'Cafe', en: 'Cafe', de: 'Cafe', ru: 'Кафе' } },
    { value: 'Eczane', labels: { tr: 'Eczane', en: 'Pharmacy', de: 'Apotheke', ru: 'Аптека' } },
    { value: 'Kuaför', labels: { tr: 'Kuaför', en: 'Hairdresser', de: 'Friseur', ru: 'Парикмахер' } },
    { value: 'Güzellik Merkezi', labels: { tr: 'Güzellik Merkezi', en: 'Beauty Center', de: 'Schönheitszentrum', ru: 'Салон красоты' } },
    { value: 'Fast Food', labels: { tr: 'Fast Food', en: 'Fast Food', de: 'Fast Food', ru: 'Фастфуд' } },
    { value: 'Shopping', labels: { tr: 'Shopping', en: 'Shopping', de: 'Shopping', ru: 'Shopping' } },
    { value: 'Vip yacht', labels: { tr: 'Vip yacht', en: 'Vip yacht', de: 'Vip yacht', ru: 'Vip yacht' } },
    { value: 'Tattoo', labels: { tr: 'Tattoo', en: 'Tattoo', de: 'Tattoo', ru: 'Tattoo' } },
    { value: 'Best of the weeek', labels: { tr: 'Best of the weeek', en: 'Best of the weeek', de: 'Best of the weeek', ru: 'Best of the weeek' } },
    { value: 'Diğer', labels: { tr: 'Diğer', en: 'Other', de: 'Andere', ru: 'Другое' } },
  ];

  @ViewChild('badgesContainer') badgesContainer?: ElementRef<HTMLDivElement>;
  @ViewChildren('badgeEl') badgeEls?: QueryList<ElementRef<HTMLButtonElement>>;

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router,
    private favorites: FavoritesService,
    private auth: AuthService,
  ) {
    this.route.queryParamMap.subscribe((p) => {
      this.city = p.get('city') || '';
      this.town = p.get('town') || p.get('district') || '';

      if (!this.city) {
        try {
          this.city = localStorage.getItem('SELECTED_CITY') || '';
          this.town = this.town || localStorage.getItem('SELECTED_TOWN') || '';
        } catch {
          // ignore
        }
      }

      if (this.town === 'Merkez') this.town = '';
      this.type = p.get('type') || '';
      this.queueCenterActiveBadge();
      this.load(true);
    });
  }

  ngAfterViewInit() {
    this.badgeEls?.changes.subscribe(() => this.queueCenterActiveBadge());
    this.queueCenterActiveBadge();
  }

  setType(option: TypeOption) {
    this.type = option.value;
    this.queueCenterActiveBadge();
    this.page = 1;
    this.items = [];
    this.load(true);
  }

  load(reset = true) {
    if (reset) {
      this.page = 1;
      this.items = [];
    }
    this.loading = true;
    let params = new HttpParams()
      .set('page', String(this.page))
      .set('limit', String(this.limit))
      .set('lang', this.currentLang());
    if (this.city) params = params.set('city', this.city);
    if (this.town) params = params.set('town', this.town);
    if (this.type) params = params.set('type', this.type);

    this.http.get(`${this.apiBase}/businesses`, { params }).subscribe({
      next: (resp: any) => {
        const list = resp?.data?.items || [];
        this.total = resp?.data?.total || 0;
        this.items = reset ? list : [...this.items, ...list];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  loadMore() {
    if (this.items.length >= this.total) return;
    this.page += 1;
    this.load(false);
  }

  goBack() {
    this.router.navigateByUrl('/tabs/home', { replaceUrl: true });
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  openDetail(it: any) {
    const slug = it?.slug;
    if (!slug) return;
    this.router.navigate(['/business', slug], {
      state: { backUrl: this.router.url || '/businesses' },
    });
  }

  text(value: any) {
    return resolveLocalizedText(value, this.currentLang()) || String(value || '').trim();
  }

  getTypeLabel(option: TypeOption) {
    const lang = this.currentLang();
    return option.labels[lang] || option.labels.tr;
  }

  isTypeActive(option: TypeOption) {
    return this.normalizeType(option.value) === this.normalizeType(this.type);
  }

  private currentLang(): AppLang {
    return detectAppLang();
  }

  get pageTitle() {
    const lang = this.currentLang();
    if (lang === 'en') return 'Businesses';
    if (lang === 'de') return 'Unternehmen';
    if (lang === 'ru') return 'Бизнесы';
    return 'İşletmeler';
  }

  isFavorite(it: any) {
    return !!it?.isFavorite;
  }

  async toggleFavorite(ev: Event, it: any) {
    ev.stopPropagation();
    const slug = String(it?.slug || '').trim();
    if (!slug) return;

    if (!this.auth.getToken()) {
      window.alert('Favorilere eklemek iÃ§in giriÅŸ yapmalÄ±sÄ±nÄ±z.');
      this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }

    if (it.__favLoading) return;
    const prev = !!it.isFavorite;
    it.__favLoading = true;
    it.isFavorite = !prev;
    try {
      const data = await this.favorites.toggle('business', slug);
      it.isFavorite = !!data?.isFavorite;
    } catch (e: any) {
      it.isFavorite = prev;
      const msg = e?.error?.error?.message || 'Favori iÅŸlemi baÅŸarÄ±sÄ±z.';
      window.alert(msg);
    } finally {
      it.__favLoading = false;
    }
  }

  private normalizeType(value: string) {
    return String(value || '').trim().toLocaleLowerCase();
  }

  private queueCenterActiveBadge() {
    setTimeout(() => this.centerActiveBadge(), 0);
  }

  private centerActiveBadge() {
    const container = this.badgesContainer?.nativeElement;
    const badges = this.badgeEls?.toArray() || [];
    if (!container || !badges.length) return;

    const activeBadge = badges.find((el) => this.isTypeActiveByValue(el.nativeElement.dataset['typeValue'] || ''))?.nativeElement;
    if (!activeBadge) return;

    const target = activeBadge.offsetLeft - (container.clientWidth / 2) + (activeBadge.clientWidth / 2);
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    container.scrollLeft = Math.max(0, Math.min(target, maxScroll));
  }

  private isTypeActiveByValue(typeValue: string) {
    return this.normalizeType(typeValue) === this.normalizeType(this.type);
  }
}

