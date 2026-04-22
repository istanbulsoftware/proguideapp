import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { AuthService } from '../core/auth/auth.service';
import { getApiBaseUrl } from '../core/api/api';
import { I18nService } from '../core/i18n/i18n.service';
import { detectAppLang, resolveLocalizedText, type AppLang } from '../core/i18n/localized-text';

@Component({
  selector: 'app-account',
  templateUrl: './account.page.html',
  styleUrls: ['./account.page.scss'],
  standalone: false,
})
export class AccountPage {
  loading = false;
  me: any = null;
  corporateLoading = false;
  corporateItems: any[] = [];
  contractLoading = false;
  contractItems: any[] = [];
  supportUnreadCount = 0;
  selectedLang = 'tr';
  private apiBase = getApiBaseUrl();

  constructor(private auth: AuthService, private router: Router, private http: HttpClient, private i18n: I18nService) {
    this.selectedLang = this.i18n.getCurrentLang();
  }

  ionViewWillEnter() {
    this.loadMe();
  }

  async loadMe() {
    if (!this.auth.getToken()) {
      this.router.navigate(['/login'], { queryParams: { redirect: '/tabs/account' } });
      return;
    }

    this.loading = true;
    try {
      this.me = await this.auth.getProfile();
      this.loadCorporate();
      this.loadContracts();
      this.loadSupportUnreadCount();
    } catch {
      this.me = null;
      this.corporateItems = [];
      this.contractItems = [];
      this.supportUnreadCount = 0;
    } finally {
      this.loading = false;
    }
  }

  loadCorporate() {
    this.loadContentList('kurumsal', 'corporateItems', 'corporateLoading');
  }

  loadContracts() {
    this.loadContentList('sozlesme', 'contractItems', 'contractLoading');
  }

  loadSupportUnreadCount() {
    this.http.get(`${this.apiBase}/me/support-tickets/unread-count`).subscribe({
      next: (resp: any) => {
        const count = Number(resp?.data?.count ?? 0);
        this.supportUnreadCount = Number.isFinite(count) ? Math.max(0, count) : 0;
      },
      error: () => {
        this.supportUnreadCount = 0;
      },
    });
  }

  openEditProfile() {
    this.router.navigateByUrl('/tabs/account/edit');
  }

  openPassword() {
    this.router.navigateByUrl('/tabs/account/password');
  }

  openPoints() {
    this.router.navigateByUrl('/tabs/account/points');
  }

  openSupport() {
    this.router.navigateByUrl('/tabs/support');
  }

  openFavorites() {
    this.router.navigateByUrl('/tabs/favorites');
  }

  async changeLang(event: any) {
    const lang = String(event?.detail?.value || '').trim().toLowerCase();
    await this.i18n.setLang(lang);
    this.selectedLang = this.i18n.getCurrentLang();
    this.loadCorporate();
    this.loadContracts();
  }

  openCorporate(item: any) {
    const slug = String(item?.slug || '').trim();
    if (!slug) return;
    this.router.navigate(['/content', slug]);
  }

  corporateTitle(item: any) {
    return this.localizedContentTitle(item, 'Kurumsal');
  }

  openContract(item: any) {
    const slug = String(item?.slug || '').trim();
    if (!slug) return;
    this.router.navigate(['/content', slug]);
  }

  contractTitle(item: any) {
    return this.localizedContentTitle(item, 'Sozlesme');
  }

  logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private loadContentList(type: 'kurumsal' | 'sozlesme', target: 'corporateItems' | 'contractItems', loadingKey: 'corporateLoading' | 'contractLoading') {
    this[loadingKey] = true;
    const params = new HttpParams()
      .set('type', type)
      .set('limit', '100')
      .set('lang', this.currentLang());

    this.http.get(`${this.apiBase}/contents`, { params }).subscribe({
      next: (resp: any) => {
        this[target] = Array.isArray(resp?.data?.items) ? resp.data.items : [];
        this[loadingKey] = false;
      },
      error: () => {
        this[target] = [];
        this[loadingKey] = false;
      },
    });
  }

  private localizedContentTitle(item: any, fallback: string) {
    return (
      resolveLocalizedText(item?.title, this.currentLang()) ||
      resolveLocalizedText(item?.translations?.[this.currentLang()]?.title, this.currentLang()) ||
      String(item?.slug || '').trim() ||
      fallback
    );
  }

  private currentLang(): AppLang {
    const current = String(this.i18n.getCurrentLang() || '').toLowerCase();
    if (current === 'tr' || current === 'en' || current === 'de' || current === 'ru') return current;
    return detectAppLang();
  }
}

