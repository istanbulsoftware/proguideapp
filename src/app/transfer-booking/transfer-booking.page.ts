import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import Swal from 'sweetalert2';
import { getApiBaseUrl } from '../core/api/api';
import { detectAppLang } from '../core/i18n/localized-text';
import { PlacePrediction, TrPlaceSearch } from '../core/places/place-search';
import { resolvePublicUrl } from '../core/api/api';

type TransferBookingShot = {
  imageUrl?: string;
  alt?: string | { tr?: string; en?: string; de?: string; ru?: string };
};

@Component({
  selector: 'app-transfer-booking',
  templateUrl: './transfer-booking.page.html',
  styleUrls: ['./transfer-booking.page.scss'],
  standalone: false,
})
export class TransferBookingPage implements OnInit {
  loading = false;
  error = '';

  fromName = '';
  toName = '';
  date = '';
  time = '';
  pax = 1;

  vehicleId = '';
  total = 0;
  currency = 'EUR';

  fromPointId: string | null = null;
  toPointId: string | null = null;
  fromLat: string | null = null;
  fromLng: string | null = null;
  toLat: string | null = null;
  toLng: string | null = null;

  fullName = '';
  email = '';
  phone = '';
  hotelAddress = '';
  hotelSuggestions: PlacePrediction[] = [];
  showHotelSuggestions = false;
  pnrNo = '';
  moreInfo = '';

  meetGreet = false;
  satisfactionShots: TransferBookingShot[] = [];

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
      this.fromName = p.get('fromName') || '';
      this.toName = p.get('toName') || '';
      this.date = p.get('date') || '';
      this.time = p.get('time') || '';
      this.pax = Number(p.get('pax') || 1);

      this.vehicleId = p.get('vehicleId') || '';
      this.total = Number(p.get('total') || 0);
      this.currency = p.get('currency') || 'EUR';

      this.fromPointId = p.get('from') || null;
      this.toPointId = p.get('to') || null;

      this.fromLat = p.get('fromLat');
      this.fromLng = p.get('fromLng');
      this.toLat = p.get('toLat');
      this.toLng = p.get('toLng');

      if (!this.date) this.date = this.today();
      if (!this.time) this.time = this.nowTime();
    });

    this.loadHomeSettings();
  }

  private today() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private nowTime() {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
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

  loadHomeSettings() {
    this.http.get(`${this.apiBase}/home-settings`).subscribe({
      next: (resp: any) => {
        const shots = Array.isArray(resp?.data?.item?.transferBookingShots)
          ? resp.data.item.transferBookingShots
          : [];
        this.satisfactionShots = shots.filter((it: any) => String(it?.imageUrl || '').trim());
      },
      error: () => {
        this.satisfactionShots = [];
      },
    });
  }

  private findPointIdByQuery(q: string) {
    const params = new URLSearchParams({ q: (q || '').trim(), limit: '1' });
    return this.http.get(`${this.apiBase}/transfer-points?${params.toString()}`);
  }

  submit() {
    this.error = '';

    if (!this.fullName || this.fullName.trim().length < 2) {
      this.error = 'Lutfen ad soyad girin.';
      return;
    }
    if (!this.email || !/\S+@\S+\.\S+/.test(this.email)) {
      this.error = 'Lutfen e-posta girin.';
      return;
    }
    if (!this.phone || this.phone.trim().length < 6) {
      this.error = 'Lutfen telefon girin.';
      return;
    }

    const hotel = this.hotelAddress.trim();
    const mergedMoreInfo = [hotel ? `Hotel address: ${hotel}` : '', this.moreInfo.trim()]
      .filter(Boolean)
      .join('\n');

    const payload: any = {
      fullName: this.fullName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      pnrNo: this.pnrNo.trim() || undefined,
      date: this.date,
      arrivalTime: this.time,
      pax: Math.min(50, Math.max(1, Number(this.pax || 1))),
      moreInfo: mergedMoreInfo || undefined,
      vehicleId: this.vehicleId || undefined,
      extras: { meetGreet: !!this.meetGreet },
    };

    if (this.fromPointId && this.toPointId) {
      payload.fromPointId = this.fromPointId;
      payload.toPointId = this.toPointId;
    } else if (this.fromLat && this.fromLng && this.toLat && this.toLng) {
      payload.fromLat = Number(this.fromLat);
      payload.fromLng = Number(this.fromLng);
      payload.toLat = Number(this.toLat);
      payload.toLng = Number(this.toLng);
      payload.fromName = this.fromName || 'From';
      payload.toName = this.toName || 'To';
    } else {
      this.error = 'Transfer bilgileri eksik.';
      return;
    }

    this.loading = true;
    this.http.post(`${this.apiBase}/transfers/bookings`, payload).subscribe({
      next: (resp: any) => {
        this.loading = false;
        const code = resp?.data?.bookingCode;
        Swal.fire({
          icon: 'success',
          title: 'Rezervasyon Alindi',
          heightAuto: false,
          text: `Kod: ${code || ''}`.trim(),
          confirmButtonText: 'Tamam',
        }).then(() => {
          this.router.navigate(['/tabs/folder/inbox']);
        });
      },
      error: (err) => {
        const apiCode = err?.error?.error?.code;
        if (apiCode === 'VALIDATION_ERROR' && !payload.fromPointId && this.fromName && this.toName) {
          this.findPointIdByQuery(this.fromName).subscribe({
            next: (fromResp: any) => {
              const fromId = fromResp?.data?.items?.[0]?._id;
              if (!fromId) {
                this.loading = false;
                this.error = 'Kalkis noktasi bulunamadi (DB).';
                return;
              }
              this.findPointIdByQuery(this.toName).subscribe({
                next: (toResp: any) => {
                  const toId = toResp?.data?.items?.[0]?._id;
                  if (!toId) {
                    this.loading = false;
                    this.error = 'Varis noktasi bulunamadi (DB).';
                    return;
                  }
                  const retryPayload: any = { ...payload, fromPointId: fromId, toPointId: toId };
                  delete retryPayload.fromLat;
                  delete retryPayload.fromLng;
                  delete retryPayload.toLat;
                  delete retryPayload.toLng;
                  delete retryPayload.fromName;
                  delete retryPayload.toName;
                  this.http.post(`${this.apiBase}/transfers/bookings`, retryPayload).subscribe({
                    next: (resp2: any) => {
                      this.loading = false;
                      const code = resp2?.data?.bookingCode;
                      Swal.fire({
                        icon: 'success',
                        title: 'Rezervasyon Alindi',
                        heightAuto: false,
                        text: `Kod: ${code || ''}`.trim(),
                        confirmButtonText: 'Tamam',
                      }).then(() => {
                        this.router.navigate(['/tabs/folder/inbox']);
                      });
                    },
                    error: (err2) => {
                      this.loading = false;
                      this.error = err2?.error?.error?.message || 'Rezervasyon olusturulamadi.';
                      Swal.fire({
                        icon: 'error',
                        heightAuto: false,
                        title: 'Hata',
                        text: this.error,
                        confirmButtonText: 'Tamam',
                      });
                    }
                  });
                },
                error: () => {
                  this.loading = false;
                  this.error = 'Varis noktasi bulunamadi (DB).';
                  Swal.fire({
                    icon: 'error',
                    heightAuto: false,
                    title: 'Hata',
                    text: this.error,
                    confirmButtonText: 'Tamam',
                  });
                }
              });
            },
            error: () => {
              this.loading = false;
              this.error = 'Kalkis noktasi bulunamadi (DB).';
              Swal.fire({
                icon: 'error',
                heightAuto: false,
                title: 'Hata',
                text: this.error,
                confirmButtonText: 'Tamam',
              });
            }
          });
          return;
        }

        this.loading = false;
        this.error = err?.error?.error?.message || 'Rezervasyon olusturulamadi.';
        Swal.fire({
          icon: 'error',
          heightAuto: false,
          title: 'Hata',
          text: this.error,
          confirmButtonText: 'Tamam',
        });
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

  shotImageUrl(item: TransferBookingShot) {
    return resolvePublicUrl(item?.imageUrl, this.apiBase);
  }

  shotAltText(item: TransferBookingShot) {
    const raw = item?.alt;
    if (typeof raw === 'string') return raw.trim();
    const lang = detectAppLang();
    return String(raw?.[lang] || raw?.tr || raw?.en || raw?.de || raw?.ru || 'Customer satisfaction').trim();
  }

  t(key: string) {
    return this.translate.instant(key);
  }
}
