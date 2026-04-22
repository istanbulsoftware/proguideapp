import { Component } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { getApiBaseUrl } from '../core/api/api';
import { AuthService } from '../core/auth/auth.service';

type ReservationItem = {
  type: 'activity' | 'transfer' | 'business' | 'tour' | 'car';
  code: string;
  status?: string;
  createdAt?: string;
  date?: string;
  time?: string | null;
  title?: string;
  city?: string;
  total?: number | null;
  currency?: string | null;
  pax?: number;
};

@Component({
  selector: 'app-my-reservations',
  templateUrl: './my-reservations.page.html',
  styleUrls: ['./my-reservations.page.scss'],
  standalone: false,
})
export class MyReservationsPage {
  loading = false;
  tab: 'upcoming' | 'past' = 'upcoming';
  upcoming: ReservationItem[] = [];
  past: ReservationItem[] = [];
  error = '';

  private apiBase = getApiBaseUrl();

  constructor(private http: HttpClient, private router: Router, private auth: AuthService, private translate: TranslateService) {}

  ionViewWillEnter() {
    this.load();
  }

  setTab(tab: 'upcoming' | 'past') {
    this.tab = tab;
  }

  load() {
    const token = this.auth.getToken();
    if (!token) {
      this.router.navigate(['/login'], { queryParams: { redirect: '/tabs/my-reservations' } });
      return;
    }

    this.loading = true;
    this.error = '';
    const params = new HttpParams().set('page', '1').set('limit', '100');

    this.http.get(`${this.apiBase}/me/reservations`, { params }).subscribe({
      next: (resp: any) => {
        const all: ReservationItem[] = resp?.data?.items || [];
        const now = Date.now();

        const upcoming = all.filter((it) => this.toTimestamp(it) >= now);
        const past = all.filter((it) => this.toTimestamp(it) < now);

        this.upcoming = upcoming.sort((a, b) => this.toTimestamp(a) - this.toTimestamp(b));
        this.past = past.sort((a, b) => this.toTimestamp(b) - this.toTimestamp(a));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        if (err?.status === 401) {
          this.auth.clear();
          this.router.navigate(['/login'], { queryParams: { redirect: '/tabs/my-reservations' } });
          return;
        }
        this.error = this.translate.instant('reservations.loadFail');
      },
    });
  }

  openDetail(it: ReservationItem) {
    if (!it?.type || !it?.code) return;
    this.router.navigate(['/my-reservation', it.type, it.code]);
  }

  typeLabel(type?: string) {
    if (type === 'activity') return this.translate.instant('reservations.type.activity');
    if (type === 'transfer') return this.translate.instant('reservations.type.transfer');
    if (type === 'business') return this.translate.instant('reservations.type.business');
    if (type === 'tour') return this.translate.instant('reservations.type.tour');
    if (type === 'car') return 'Car Rental';
    return this.translate.instant('reservations.type.default');
  }

  statusLabel(status?: string) {
    const s = String(status || '').toLowerCase();
    if (s === 'approved' || s === 'confirmed') return this.translate.instant('reservations.status.approved');
    if (s === 'pending' || s === 'pending_payment' || s === 'paid') return this.translate.instant('reservations.status.pending');
    if (s === 'canceled' || s === 'cancelled') return this.translate.instant('reservations.status.canceled');
    if (s === 'completed') return this.translate.instant('reservations.status.completed');
    return status || this.translate.instant('common.none');
  }

  whenText(it: ReservationItem) {
    const date = String(it?.date || '').trim();
    const time = String(it?.time || '').trim();
    if (!date && !time) return this.translate.instant('common.none');
    if (!time) return date;
    return `${date} ${time}`;
  }

  private toTimestamp(it: ReservationItem): number {
    const datePart = String(it?.date || '').trim();
    if (!datePart) return 0;

    const timePart = String(it?.time || '').trim() || '23:59';
    const text = `${datePart}T${timePart.length === 5 ? `${timePart}:00` : timePart}`;
    const t = new Date(text).getTime();
    return Number.isFinite(t) ? t : 0;
  }
}
