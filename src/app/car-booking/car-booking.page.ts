import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import Swal from 'sweetalert2';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { detectAppLang } from '../core/i18n/localized-text';
import { PlacePrediction, TrPlaceSearch } from '../core/places/place-search';

@Component({
  selector: 'app-car-booking',
  templateUrl: './car-booking.page.html',
  styleUrls: ['./car-booking.page.scss'],
  standalone: false,
})
export class CarBookingPage implements OnInit {
  loading = false;
  error = '';

  carRentalId = '';
  title = '';
  city = '';
  currency = 'TRY';
  priceDaily = 0;
  imageUrl = '';

  startDate = '';
  endDate = '';
  pickupTime = '';
  hotelAddress = '';
  hotelSuggestions: PlacePrediction[] = [];
  showHotelSuggestions = false;
  pickupLocation = '';
  dropoffLocation = '';
  notes = '';

  fullName = '';
  email = '';
  phone = '';

  private apiBase = getApiBaseUrl();
  private placeSearch = new TrPlaceSearch();
  private hotelSearchTimer: any = null;

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    this.route.queryParamMap.subscribe((p) => {
      this.carRentalId = p.get('carRentalId') || '';
      this.title = p.get('title') || '';
      this.city = p.get('city') || '';
      this.currency = p.get('currency') || 'TRY';
      this.priceDaily = Number(p.get('priceDaily') || 0);
      this.imageUrl = p.get('imageUrl') || '';

      this.startDate = p.get('startDate') || this.today();
      this.endDate = p.get('endDate') || this.addDays(this.startDate, 2);
      this.pickupTime = p.get('pickupTime') || this.nowTime();
      this.pickupLocation = this.city || '';
      this.dropoffLocation = this.city || '';
    });
  }

  private today() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private addDays(yyyyMmDd: string, days: number) {
    const [y, m, d] = yyyyMmDd.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + (days || 0));
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  private nowTime() {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  calcDays() {
    const [sy, sm, sd] = (this.startDate || '').split('-').map(Number);
    const [ey, em, ed] = (this.endDate || '').split('-').map(Number);
    if (!sy || !sm || !sd || !ey || !em || !ed) return 1;
    const s = Date.UTC(sy, sm - 1, sd);
    const e = Date.UTC(ey, em - 1, ed);
    const diff = Math.floor((e - s) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff);
  }

  formatPrice(value: any, currency?: string) {
    const num = Number(value || 0);
    const cur = currency || 'TRY';
    try {
      return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num) + ' ' + cur;
    } catch {
      return `${num} ${cur}`;
    }
  }

  totalPrice() {
    return Math.max(0, this.calcDays() * Number(this.priceDaily || 0));
  }

  submit() {
    this.error = '';

    if (!this.carRentalId) {
      this.error = 'Arac secimi eksik.';
      Swal.fire({ icon: 'error', title: 'Hata', heightAuto: false, text: this.error, confirmButtonText: 'Tamam' });
      return;
    }
    if (!this.fullName || this.fullName.trim().length < 2) {
      this.error = 'Lutfen ad soyad girin.';
      Swal.fire({ icon: 'error', title: 'Hata', heightAuto: false, text: this.error, confirmButtonText: 'Tamam' });
      return;
    }
    if (!this.email || !/\S+@\S+\.\S+/.test(this.email)) {
      this.error = 'Lutfen e-posta girin.';
      Swal.fire({ icon: 'error', title: 'Hata', heightAuto: false, text: this.error, confirmButtonText: 'Tamam' });
      return;
    }
    if (!this.phone || this.phone.trim().length < 6) {
      this.error = 'Lutfen telefon girin.';
      Swal.fire({ icon: 'error', title: 'Hata', heightAuto: false, text: this.error, confirmButtonText: 'Tamam' });
      return;
    }
    if (!this.startDate || !this.endDate) {
      this.error = 'Lutfen tarihleri secin.';
      Swal.fire({ icon: 'error', title: 'Hata', heightAuto: false, text: this.error, confirmButtonText: 'Tamam' });
      return;
    }

    const payload: any = {
      carRentalId: this.carRentalId,
      fullName: this.fullName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      startDate: this.startDate,
      endDate: this.endDate,
      pickupTime: this.pickupTime.trim() || undefined,
      pickupLocation: this.hotelAddress.trim() || this.pickupLocation.trim() || undefined,
      dropoffLocation: this.hotelAddress.trim() || this.dropoffLocation.trim() || undefined,
      notes: this.notes.trim() || undefined,
    };

    this.loading = true;
    this.http.post(`${this.apiBase}/car-rentals/bookings`, payload).subscribe({
      next: (resp: any) => {
        this.loading = false;
        const code = resp?.data?.item?.bookingCode || '';
        Swal.fire({
          icon: 'success',
          title: 'Rezervasyon Alindi',
          heightAuto: false,
          text: `Kod: ${code}`.trim(),
          confirmButtonText: 'Tamam',
        }).then(() => this.router.navigate(['/tabs/folder/inbox']));
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error?.message || 'Rezervasyon olusturulamadi.';
        Swal.fire({ icon: 'error', title: 'Hata', heightAuto: false, text: this.error, confirmButtonText: 'Tamam' });
      }
    });
  }

  goBack() {
    history.back();
  }

  onHotelAddressInput(value: string) {
    this.hotelAddress = String(value || '');
    if (this.hotelSearchTimer) clearTimeout(this.hotelSearchTimer);
    const q = this.hotelAddress.trim();
    if (q.length < 2) {
      this.hotelSuggestions = [];
      this.showHotelSuggestions = false;
      return;
    }
    this.hotelSearchTimer = setTimeout(async () => {
      const list = await this.placeSearch.search(q, { lang: detectAppLang(), country: 'tr' });
      if (q !== this.hotelAddress.trim()) return;
      this.hotelSuggestions = list;
      this.showHotelSuggestions = list.length > 0;
    }, 220);
  }

  onHotelAddressFocus() {
    this.showHotelSuggestions = this.hotelSuggestions.length > 0;
  }

  onHotelAddressBlur() {
    setTimeout(() => {
      this.showHotelSuggestions = false;
    }, 120);
  }

  pickHotelSuggestion(ev: Event, item: PlacePrediction) {
    ev.preventDefault();
    this.hotelAddress = item.description;
    this.showHotelSuggestions = false;
  }

  t(key: string) {
    return this.translate.instant(key);
  }
}
