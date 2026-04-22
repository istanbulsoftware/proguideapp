import { Component } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-auth-forgot-password',
  templateUrl: './auth-forgot-password.page.html',
  styleUrls: ['./auth-forgot-password.page.scss'],
  standalone: false,
})
export class AuthForgotPasswordPage {
  email = '';
  code = '';
  newPassword = '';
  confirmPassword = '';
  loading = false;
  sendingCode = false;
  codeSent = false;

  constructor(private auth: AuthService, private router: Router, private translate: TranslateService) {}

  async sendCode() {
    const email = String(this.email || '').trim();
    if (!email) {
      await Swal.fire({
        icon: 'error',
        title: this.translate.instant('auth.missingInfoTitle'),
        text: this.translate.instant('auth.forgot.emailRequired'),
        heightAuto: false,
      });
      return;
    }

    this.sendingCode = true;
    try {
      await this.auth.sendForgotPasswordCode(email);
      this.codeSent = true;
      await Swal.fire({
        icon: 'success',
        title: this.translate.instant('auth.forgot.codeSentTitle'),
        text: this.translate.instant('auth.forgot.codeSentText'),
        heightAuto: false,
      });
    } catch (e: any) {
      const msg = e?.error?.error?.message || this.translate.instant('auth.forgot.sendCodeFailed');
      await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
    } finally {
      this.sendingCode = false;
    }
  }

  async submit() {
    const email = String(this.email || '').trim();
    const code = String(this.code || '').trim();
    const newPassword = String(this.newPassword || '').trim();
    const confirmPassword = String(this.confirmPassword || '').trim();

    if (!email || !code || !newPassword || !confirmPassword) {
      await Swal.fire({
        icon: 'error',
        title: this.translate.instant('auth.missingInfoTitle'),
        text: this.translate.instant('auth.forgot.fillAllFields'),
        heightAuto: false,
      });
      return;
    }

    if (newPassword.length < 6) {
      await Swal.fire({
        icon: 'error',
        title: this.translate.instant('auth.errorTitle'),
        text: this.translate.instant('auth.register.passwordShort'),
        heightAuto: false,
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      await Swal.fire({
        icon: 'error',
        title: this.translate.instant('auth.errorTitle'),
        text: this.translate.instant('auth.forgot.passwordMismatch'),
        heightAuto: false,
      });
      return;
    }

    this.loading = true;
    try {
      await this.auth.forgotPassword(email, code, newPassword);
      await Swal.fire({
        icon: 'success',
        title: this.translate.instant('auth.forgot.successTitle'),
        text: this.translate.instant('auth.forgot.successText'),
        heightAuto: false,
      });
      this.router.navigate(['/login']);
    } catch (e: any) {
      const msg = e?.error?.error?.message || this.translate.instant('auth.forgot.failed');
      await Swal.fire({ icon: 'error', title: this.translate.instant('auth.errorTitle'), text: msg, heightAuto: false });
    } finally {
      this.loading = false;
    }
  }

  goLogin() {
    this.router.navigate(['/login']);
  }
}
