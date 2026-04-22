import { Component } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
import { getApiBaseUrl } from '../core/api/api';
import { I18nService } from '../core/i18n/i18n.service';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-support',
  templateUrl: './support.page.html',
  styleUrls: ['./support.page.scss'],
  standalone: false,
})
export class SupportPage {
  loading = false;
  creating = false;
  segment: 'open' | 'answered' = 'open';
  items: any[] = [];
  form = {
    subject: '',
    message: '',
  };

  private apiBase = getApiBaseUrl();

  constructor(
    private http: HttpClient,
    private router: Router,
    private i18n: I18nService,
    private translate: TranslateService,
    private auth: AuthService
  ) {}

  ionViewWillEnter() {
    this.load();
  }

  segmentChanged(ev: any) {
    const value = String(ev?.detail?.value || 'open').trim();
    this.segment = value === 'answered' ? 'answered' : 'open';
    this.load();
  }

  load() {
    this.loading = true;
    const params = new HttpParams().set('status', this.segment).set('page', '1').set('limit', '100');
    this.http.get(`${this.apiBase}/me/support-tickets`, { params }).subscribe({
      next: (resp: any) => {
        this.items = Array.isArray(resp?.data?.items) ? resp.data.items : [];
        this.loading = false;
      },
      error: async (e) => {
        this.items = [];
        this.loading = false;
        await this.handleHttpError(e);
      },
    });
  }

  openDetail(item: any) {
    const id = String(item?._id || '').trim();
    if (!id) return;
    this.router.navigateByUrl(`/tabs/support/${id}`);
  }

  async create() {
    const subject = String(this.form.subject || '').trim();
    const message = String(this.form.message || '').trim();
    if (subject.length < 3) {
      await Swal.fire({
        icon: 'warning',
        title: this.translate.instant('auth.errorTitle'),
        text: this.translate.instant('support.validation.subjectMin'),
        heightAuto: false,
      });
      return;
    }
    if (message.length < 5) {
      await Swal.fire({
        icon: 'warning',
        title: this.translate.instant('auth.errorTitle'),
        text: this.translate.instant('support.validation.messageMin'),
        heightAuto: false,
      });
      return;
    }

    this.creating = true;
    this.http.post(`${this.apiBase}/me/support-tickets`, { subject, message }).subscribe({
      next: () => {
        this.form.subject = '';
        this.form.message = '';
        this.creating = false;
        this.segment = 'open';
        this.load();
      },
      error: async (e) => {
        this.creating = false;
        await this.handleHttpError(e, this.translate.instant('support.validation.createFail'));
      },
    });
  }

  statusText(item: any) {
    return String(item?.status || '').trim() === 'answered'
      ? this.translate.instant('support.status.answered')
      : this.translate.instant('support.status.waiting');
  }

  currentLang() {
    return this.i18n.getCurrentLang();
  }

  async changeLang(event: any) {
    const lang = String(event?.detail?.value || '').trim();
    await this.i18n.setLang(lang);
  }

  formatDate(value: any) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return '-';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d} ${h}:${min}`;
  }

  private async handleHttpError(e: any, fallback?: string) {
    if (this.isUnauthorized(e)) {
      this.auth.logout();
      await Swal.fire({
        icon: 'warning',
        title: this.translate.instant('auth.loginRequiredTitle'),
        text: this.translate.instant('auth.loginRequiredText'),
        heightAuto: false,
      });
      this.router.navigate(['/login'], { queryParams: { redirect: '/tabs/support' } });
      return;
    }

    const msg = e?.error?.error?.message || fallback || this.translate.instant('auth.errorTitle');
    await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
  }

  private isUnauthorized(error: any) {
    return Number(error?.status || 0) === 401 || String(error?.error?.error?.code || '').trim() === 'UNAUTHORIZED';
  }
}
