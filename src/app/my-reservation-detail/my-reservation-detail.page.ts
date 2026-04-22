import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { getApiBaseUrl } from '../core/api/api';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-my-reservation-detail',
  templateUrl: './my-reservation-detail.page.html',
  styleUrls: ['./my-reservation-detail.page.scss'],
  standalone: false,
})
export class MyReservationDetailPage {
  loading = false;
  error = '';
  type = '';
  code = '';
  item: any = null;

  private apiBase = getApiBaseUrl();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private auth: AuthService,
    private translate: TranslateService
  ) {}

  ionViewWillEnter() {
    const token = this.auth.getToken();
    if (!token) {
      this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }

    this.type = String(this.route.snapshot.paramMap.get('type') || '').trim();
    this.code = String(this.route.snapshot.paramMap.get('code') || '').trim();
    if (!this.type || !this.code) {
      this.error = this.translate.instant('reservations.detailMissing');
      return;
    }

    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';
    this.http.get(`${this.apiBase}/me/reservations/${encodeURIComponent(this.type)}/${encodeURIComponent(this.code)}`).subscribe({
      next: (resp: any) => {
        this.item = resp?.data?.item || null;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        if (err?.status === 401) {
          this.auth.clear();
          this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
          return;
        }
        this.error = this.translate.instant('reservations.detailLoadFail');
      },
    });
  }

  goBack() {
    this.router.navigate(['/tabs/my-reservations']);
  }

  typeLabel(type?: string) {
    if (type === 'activity') return this.translate.instant('reservations.type.activity');
    if (type === 'transfer') return this.translate.instant('reservations.type.transfer');
    if (type === 'business') return this.translate.instant('reservations.type.business');
    if (type === 'tour') return this.translate.instant('reservations.type.tour');
    if (type === 'car') return this.translate.instant('reservations.type.car');
    return this.translate.instant('reservations.type.default');
  }
}
