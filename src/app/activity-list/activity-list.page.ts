import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { FavoritesService } from '../core/favorites/favorites.service';
import { AuthService } from '../core/auth/auth.service';
import { detectAppLang, resolveLocalizedText } from '../core/i18n/localized-text';

@Component({
  selector: 'app-activity-list',
  templateUrl: './activity-list.page.html',
  styleUrls: ['./activity-list.page.scss'],
  standalone: false,
})
export class ActivityListPage {
  city = '';
  town = '';
  q = '';
  page = 1;
  limit = 10;
  total = 0;
  loading = false;
  items: any[] = [];

  private apiBase = getApiBaseUrl();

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
      this.q = p.get('q') || '';

      if (!this.city) {
        try {
          this.city = localStorage.getItem('SELECTED_CITY') || '';
          this.town = this.town || localStorage.getItem('SELECTED_TOWN') || '';
        } catch {
          // ignore
        }
      }

      if (this.town === 'Merkez') this.town = '';
      this.load(true);
    });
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
    if (this.q) params = params.set('q', this.q);

    this.http.get(`${this.apiBase}/activities`, { params }).subscribe({
      next: (resp: any) => {
        const list = resp?.data?.items || [];
        this.total = resp?.data?.total || 0;
        this.items = reset ? list : [...this.items, ...list];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  loadMore() {
    if (this.items.length >= this.total) return;
    this.page += 1;
    this.load(false);
  }

  goBack() {
    this.router.navigateByUrl('/tabs/home');
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  openDetail(it: any) {
    const slug = it?.slug;
    if (!slug) return;
    this.router.navigate(['/activity', slug], {
      state: { backUrl: this.router.url || '/activities' },
    });
  }

  titleText(it: any) {
    return resolveLocalizedText(it?.title, this.currentLang()) || String(it?.title || '').trim();
  }

  cityText(it: any) {
    return resolveLocalizedText(it?.city, this.currentLang()) || String(it?.city || '').trim();
  }

  townText(it: any) {
    return resolveLocalizedText(it?.town, this.currentLang()) || String(it?.town || '').trim();
  }

  private currentLang() {
    return detectAppLang();
  }

  isFavorite(it: any) {
    return !!it?.isFavorite;
  }

  async toggleFavorite(ev: Event, it: any) {
    ev.stopPropagation();
    const slug = String(it?.slug || '').trim();
    if (!slug) return;

    if (!this.auth.getToken()) {
      window.alert('Favorilere eklemek için giriş yapmalısınız.');
      this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }

    if (it.__favLoading) return;
    const prev = !!it.isFavorite;
    it.__favLoading = true;
    it.isFavorite = !prev;
    try {
      const data = await this.favorites.toggle('activity', slug);
      it.isFavorite = !!data?.isFavorite;
    } catch (e: any) {
      it.isFavorite = prev;
      const msg = e?.error?.error?.message || 'Favori işlemi başarısız.';
      window.alert(msg);
    } finally {
      it.__favLoading = false;
    }
  }
}
