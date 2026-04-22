import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { detectAppLang, resolveLocalizedText } from '../core/i18n/localized-text';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';

@Component({
  selector: 'app-transfer-results',
  templateUrl: './transfer-results.page.html',
  styleUrls: ['./transfer-results.page.scss'],
  standalone: false,
})
export class TransferResultsPage implements OnInit {
  options: any[] = [];
  meta: any = null;
  loading = false;
  error = '';
  private lastParams: any = {};

  private apiBase = getApiBaseUrl();

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router, private translate: TranslateService) {}

  ngOnInit() {
    this.route.queryParamMap.subscribe((params) => {
      const from = params.get('from') || '';
      const to = params.get('to') || '';
      const pax = Number(params.get('pax') || 1);

      const fromLat = params.get('fromLat');
      const fromLng = params.get('fromLng');
      const toLat = params.get('toLat');
      const toLng = params.get('toLng');
      const fromName = params.get('fromName') || '';
      const toName = params.get('toName') || '';
      const date = params.get('date') || '';
      const time = params.get('time') || '';

      const hasIds = !!(from && to);
      const hasCoords = !!(fromLat && fromLng && toLat && toLng);
      if (!hasIds && !hasCoords) {
        this.error = this.translate.instant('transferResults.errors.noPoints');
        return;
      }

      this.lastParams = { from, to, pax, fromLat, fromLng, toLat, toLng, fromName, toName, date, time };
      this.load({
        from,
        to,
        pax,
        fromLat,
        fromLng,
        toLat,
        toLng,
        fromName,
        toName,
      });
    });
  }

  load(input: {
    from?: string;
    to?: string;
    pax: number;
    fromLat?: string | null;
    fromLng?: string | null;
    toLat?: string | null;
    toLng?: string | null;
    fromName?: string;
    toName?: string;
  }) {
    this.loading = true;
    this.error = '';
    let params = new HttpParams().set('pax', String(input.pax || 1)).set('lang', this.currentLang());
    if (input.from && input.to) {
      params = params.set('from', input.from).set('to', input.to);
    } else if (input.fromLat && input.fromLng && input.toLat && input.toLng) {
      params = params
        .set('fromLat', input.fromLat)
        .set('fromLng', input.fromLng)
        .set('toLat', input.toLat)
        .set('toLng', input.toLng);
      if (input.fromName) params = params.set('fromName', input.fromName);
      if (input.toName) params = params.set('toName', input.toName);
    }
    this.http.get(`${this.apiBase}/transfers/quote`, { params }).subscribe(
      (resp: any) => {
        this.meta = resp?.data || null;
        this.options = resp?.data?.options || [];
        this.loading = false;
      },
      (err) => {
        this.loading = false;
        this.error = err?.error?.error?.message || this.translate.instant('transferResults.errors.loadFailed');
      }
    );
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  text(value: any) {
    return resolveLocalizedText(value, this.currentLang()) || String(value || '').trim();
  }

  formatPrice(value: any, currency?: string) {
    const num = Number(value || 0);
    const cur = currency || 'EUR';
    try {
      return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num) + ' ' + cur;
    } catch {
      return `${num} ${cur}`;
    }
  }

  goBack() {
    history.back();
  }

  goBooking(opt: any) {
    const qp: any = {
      pax: this.lastParams?.pax || 1,
      fromName: this.lastParams?.fromName || this.meta?.from?.name || '',
      toName: this.lastParams?.toName || this.meta?.to?.name || '',
      date: this.lastParams?.date || '',
      time: this.lastParams?.time || '',
      vehicleId: opt?.vehicleId || '',
      total: opt?.total || 0,
      currency: opt?.currency || 'EUR',
    };

    if (this.lastParams?.from && this.lastParams?.to) {
      qp.from = this.lastParams.from;
      qp.to = this.lastParams.to;
    } else if (this.lastParams?.fromLat && this.lastParams?.fromLng && this.lastParams?.toLat && this.lastParams?.toLng) {
      qp.fromLat = this.lastParams.fromLat;
      qp.fromLng = this.lastParams.fromLng;
      qp.toLat = this.lastParams.toLat;
      qp.toLng = this.lastParams.toLng;
    }

    this.router.navigate(['/transfer-booking'], { queryParams: qp });
  }

  private currentLang() {
    return detectAppLang();
  }
}
