import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';

@Component({
  selector: 'app-property-list',
  templateUrl: './property-list.page.html',
  styleUrls: ['./property-list.page.scss'],
  standalone: false,
})
export class PropertyListPage {
  city = '';
  town = '';
  status: '' | 'rent' | 'sale' = '';

  page = 1;
  limit = 10;
  total = 0;
  loading = false;
  items: any[] = [];

  private apiBase = getApiBaseUrl();

  statuses: Array<{ key: '' | 'rent' | 'sale'; label: string }> = [
    { key: '', label: 'Tümü' },
    { key: 'rent', label: 'Kiralık' },
    { key: 'sale', label: 'Satılık' },
  ];

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {
    this.route.queryParamMap.subscribe((p) => {
      this.city = p.get('city') || '';
      this.town = p.get('town') || p.get('district') || '';
      this.status = (p.get('status') as any) || '';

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

  setStatus(s: '' | 'rent' | 'sale') {
    this.status = s;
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
      .set('limit', String(this.limit));

    if (this.city) params = params.set('city', this.city);
    if (this.town) params = params.set('town', this.town);
    if (this.status) params = params.set('status', this.status);

    this.http.get(`${this.apiBase}/properties`, { params }).subscribe({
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
    this.router.navigateByUrl('/tabs/home', { replaceUrl: true });
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  openDetail(it: any) {
    const slug = it?.slug;
    if (!slug) return;
    this.router.navigate(['/property', slug], {
      state: { backUrl: this.router.url || '/tabs/properties' },
    });
  }

  currencySymbol(c?: string) {
    const cur = String(c || 'TRY').toUpperCase();
    if (cur === 'TRY') return '₺';
    if (cur === 'USD') return '$';
    if (cur === 'EUR') return '€';
    return cur;
  }

  bestPrice(it: any) {
    const monthly = Number(it?.priceMonthly || 0);
    const weekly = Number(it?.priceWeekly || 0);
    const daily = Number(it?.priceDaily || 0);
    return monthly || weekly || daily || 0;
  }
}
