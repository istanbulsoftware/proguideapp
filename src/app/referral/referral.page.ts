import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-referral',
  templateUrl: './referral.page.html',
  styleUrls: ['./referral.page.scss'],
  standalone: false,
})
export class ReferralPage implements OnInit {
  me: any = null;
  loading = false;
  code = '';

  constructor(private auth: AuthService, private router: Router, private translate: TranslateService) {}

  ngOnInit() {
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

  async apply() {
    const code = String(this.code || '').trim();
    if (!code) return;
    try {
      await this.auth.applyReferral(code);
      await Swal.fire({
        icon: 'success',
        title: this.translate.instant('referral.appliedTitle'),
        text: this.translate.instant('referral.appliedText'),
        heightAuto: false,
      });
      this.code = '';
      await this.loadMe();
      this.router.navigateByUrl('/tabs/home', { replaceUrl: true });
    } catch (e: any) {
      const msg = e?.error?.error?.message || this.translate.instant('referral.applyFail');
      await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
    }
  }

  skip() {
    this.router.navigateByUrl('/tabs/home', { replaceUrl: true });
  }
}
