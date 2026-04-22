import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { FavoritesService } from '../core/favorites/favorites.service';
import { resolvePublicUrl, getApiBaseUrl } from '../core/api/api';

@Component({
  selector: 'app-account-favorites',
  templateUrl: './account-favorites.page.html',
  styleUrls: ['./account-favorites.page.scss'],
  standalone: false,
})
export class AccountFavoritesPage {
  loading = false;
  segment: 'activity' | 'business' = 'activity';
  activities: any[] = [];
  businesses: any[] = [];
  totals = { activities: 0, businesses: 0 };

  private apiBase = getApiBaseUrl();

  constructor(private favorites: FavoritesService, private router: Router, private translate: TranslateService) {}

  ionViewWillEnter() {
    this.load();
  }

  async load() {
    this.loading = true;
    try {
      const data = await this.favorites.list('all');
      this.activities = Array.isArray(data?.activities) ? data.activities : [];
      this.businesses = Array.isArray(data?.businesses) ? data.businesses : [];
      this.totals = data?.totals || { activities: this.activities.length, businesses: this.businesses.length };
      if (!this.activities.length && this.businesses.length) this.segment = 'business';
    } catch (e: any) {
      this.activities = [];
      this.businesses = [];
      this.totals = { activities: 0, businesses: 0 };
      const msg = e?.error?.error?.message || this.translate.instant('favorites.loadFail');
      window.alert(msg);
    } finally {
      this.loading = false;
    }
  }

  segmentChanged(ev: any) {
    const v = String(ev?.detail?.value || '');
    if (v === 'activity' || v === 'business') this.segment = v;
  }

  openActivity(item: any) {
    const slug = String(item?.slug || '').trim();
    if (!slug) return;
    this.router.navigate(['/activity', slug]);
  }

  openBusiness(item: any) {
    const slug = String(item?.slug || '').trim();
    if (!slug) return;
    this.router.navigate(['/business', slug]);
  }

  async remove(type: 'activity' | 'business', item: any) {
    const slug = String(item?.slug || '').trim();
    if (!slug) return;
    item.__favLoading = true;
    try {
      await this.favorites.toggle(type, slug);
      await this.load();
    } finally {
      item.__favLoading = false;
    }
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }
}
