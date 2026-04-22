import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-auth-login',
  templateUrl: './auth-login.page.html',
  styleUrls: ['./auth-login.page.scss'],
  standalone: false,
})
export class AuthLoginPage {
  email = '';
  password = '';
  loading = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private translate: TranslateService
  ) {}

  async submit() {
    const email = String(this.email || '').trim();
    const password = String(this.password || '').trim();
    if (!email || !password) {
      await Swal.fire({
        icon: 'error',
        title: this.translate.instant('auth.missingInfoTitle'),
        text: this.translate.instant('auth.missingInfoText'),
        heightAuto: false,
      });
      return;
    }

    this.loading = true;
    try {
      const token = await this.auth.login(email, password);
      if (!token) throw new Error('TOKEN_MISSING');
      const redirect = String(this.route.snapshot.queryParamMap.get('redirect') || '').trim();
      if (redirect) {
        this.router.navigateByUrl(redirect, { replaceUrl: true });
      } else {
        this.router.navigate(['/referral']);
      }
    } catch (e: any) {
      const msg = e?.error?.error?.message || this.translate.instant('auth.login.failed');
      await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
    } finally {
      this.loading = false;
    }
  }

  goRegister() {
    this.router.navigate(['/register']);
  }

  goForgotPassword() {
    this.router.navigate(['/forgot-password']);
  }
  continueAsGuest() {
    this.auth.logout();
    this.router.navigateByUrl('/tabs/home', { replaceUrl: true });
  }
}
