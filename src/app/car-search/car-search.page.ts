import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { detectAppLang, resolveLocalizedText } from '../core/i18n/localized-text';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';

@Component({
  selector: 'app-car-search',
  templateUrl: './car-search.page.html',
  styleUrls: ['./car-search.page.scss'],
  standalone: false,
})
export class CarSearchPage {
  q = '';
  city = '';
  sort = 'newest';
  page = 1;
  limit = 10;
  total = 0;
  loading = false;
  cars: any[] = [];

  private http: HttpClient;
  private route: ActivatedRoute;
  private router: Router;
  private apiBase = getApiBaseUrl();

  constructor(http: HttpClient, route: ActivatedRoute, router: Router) {
    this.http = http;
    this.route = route;
    this.router = router;
    this.route.queryParamMap.subscribe((params) => {
      const cityParam = params.get('city');
      if (cityParam) this.city = cityParam;
      this.load(true);
    });
  }

  load(reset = true) {
    if (reset) {
      this.page = 1;
      this.cars = [];
    }
    this.loading = true;
    let params = new HttpParams()
      .set('page', String(this.page))
      .set('limit', String(this.limit))
      .set('lang', this.currentLang());
    if (this.q) params = params.set('q', this.q);
    if (this.city) params = params.set('city', this.city);
    this.http.get(`${this.apiBase}/car-rentals`, { params }).subscribe((resp: any) => {
      const items = resp?.data?.items || [];
      this.total = resp?.data?.total || 0;
      const merged = reset ? items : [...this.cars, ...items];
      this.cars = this.applySort(merged);
      this.loading = false;
    }, () => {
      this.loading = false;
    });
  }

  loadMore() {
    if (this.cars.length >= this.total) return;
    this.page += 1;
    this.load(false);
  }

  applySort(items: any[]) {
    const list = [...items];
    switch (this.sort) {
      case 'price_asc':
        return list.sort((a, b) => (a?.priceDaily || 0) - (b?.priceDaily || 0));
      case 'price_desc':
        return list.sort((a, b) => (b?.priceDaily || 0) - (a?.priceDaily || 0));
      case 'rating':
        return list.sort((a, b) => (b?.ratingAvg || 0) - (a?.ratingAvg || 0));
      case 'popular':
        return list.sort((a, b) => (b?.rentCount || 0) - (a?.rentCount || 0));
      case 'newest':
      default:
        return list;
    }
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  text(value: any) {
    return resolveLocalizedText(value, this.currentLang()) || String(value || '').trim();
  }

  goBack() {
    history.back();
  }

  goBooking(car: any) {
    this.router.navigate(['/car-booking'], {
      queryParams: {
        carRentalId: car?._id || '',
        title: this.text(car?.title),
        city: this.text(car?.city),
        currency: car?.currency || 'TRY',
        priceDaily: car?.priceDaily || 0,
        imageUrl: car?.coverImage?.url || car?.image || '',
      }
    });
  }

  private currentLang() {
    return detectAppLang();
  }
}
