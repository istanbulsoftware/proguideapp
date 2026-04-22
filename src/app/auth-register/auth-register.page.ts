import { Component } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-auth-register',
  templateUrl: './auth-register.page.html',
  styleUrls: ['./auth-register.page.scss'],
  standalone: false,
})
export class AuthRegisterPage {
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  loading = false;

  constructor(private auth: AuthService, private router: Router, private translate: TranslateService) {}

  async submit() {
    const firstName = String(this.firstName || '').trim();
    const lastName = String(this.lastName || '').trim();
    const email = String(this.email || '').trim();
    const password = String(this.password || '').trim();
    if (!firstName || !lastName || !email || !password) {
      await Swal.fire({
        icon: 'error',
        title: this.translate.instant('auth.missingInfoTitle'),
        text: this.translate.instant('auth.missingInfoText'),
        heightAuto: false,
      });
      return;
    }
    if (password.length < 6) {
      await Swal.fire({
        icon: 'error',
        title: this.translate.instant('auth.errorTitle'),
        text: this.translate.instant('auth.register.passwordShort'),
        heightAuto: false,
      });
      return;
    }

    this.loading = true;
    try {
      const fullName = `${firstName} ${lastName}`.trim();
      const token = await this.auth.register(email, password, fullName);
      if (!token) throw new Error('TOKEN_MISSING');
      this.router.navigate(['/referral']);
    } catch (e: any) {
      const msg = e?.error?.error?.message || this.translate.instant('auth.register.failed');
      await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
    } finally {
      this.loading = false;
    }
  }

  goLogin() {
    this.router.navigate(['/login']);
  }
}
