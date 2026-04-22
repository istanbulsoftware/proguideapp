import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-account-points',
  templateUrl: './account-points.page.html',
  styleUrls: ['./account-points.page.scss'],
  standalone: false,
})
export class AccountPointsPage {
  loading = false;
  me: any = null;

  constructor(private auth: AuthService, private router: Router) {}

  ionViewWillEnter() {
    this.loadMe();
  }

  async loadMe() {
    this.loading = true;
    try {
      this.me = await this.auth.me();
    } catch {
      this.me = null;
    } finally {
      this.loading = false;
    }
  }

  openReferral() {
    this.router.navigateByUrl('/referral');
  }
}
