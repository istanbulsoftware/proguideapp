import { Component } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
import { FavoritesService } from '../core/favorites/favorites.service';
import { AuthService } from '../core/auth/auth.service';
import { resolvePublicUrl, getApiBaseUrl } from '../core/api/api';

@Component({
  selector: 'app-favorites',
  templateUrl: './favorites.page.html',
  styleUrls: ['./favorites.page.scss'],
  standalone: false,
})
export class FavoritesPage {
  loading = false;
  segment: 'activity' | 'business' = 'activity';
  activities: any[] = [];
  businesses: any[] = [];
  totals = { activities: 0, businesses: 0 };

  private apiBase = getApiBaseUrl();

  constructor(
    private favorites: FavoritesService,
    private router: Router,
    private translate: TranslateService,
    private auth: AuthService
  ) {}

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
      if (this.isUnauthorized(e)) {
        this.auth.logout();
        await Swal.fire({
          icon: 'warning',
          title: this.translate.instant('auth.loginRequiredTitle'),
          text: this.translate.instant('auth.loginRequiredText'),
          heightAuto: false,
        });
        this.router.navigate(['/login'], { queryParams: { redirect: '/tabs/favorites' } });
      } else {
        const msg = e?.error?.error?.message || this.translate.instant('favorites.loadFail');
        await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
      }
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
    } catch (e: any) {
      if (this.isUnauthorized(e)) {
        this.auth.logout();
        await Swal.fire({
          icon: 'warning',
          title: this.translate.instant('auth.loginRequiredTitle'),
          text: this.translate.instant('auth.loginRequiredText'),
          heightAuto: false,
        });
        this.router.navigate(['/login'], { queryParams: { redirect: '/tabs/favorites' } });
      } else {
        const msg = e?.error?.error?.message || this.translate.instant('favorites.loadFail');
        await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
      }
    } finally {
      item.__favLoading = false;
    }
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  private isUnauthorized(error: any) {
    return Number(error?.status || 0) === 401 || String(error?.error?.error?.code || '').trim() === 'UNAUTHORIZED';
  }
}
