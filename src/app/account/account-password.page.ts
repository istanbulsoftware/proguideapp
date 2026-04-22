import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-account-password',
  templateUrl: './account-password.page.html',
  styleUrls: ['./account-password.page.scss'],
  standalone: false,
})
export class AccountPasswordPage {
  saving = false;
  form = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };

  constructor(private auth: AuthService, private router: Router, private translate: TranslateService) {}

  async save() {
    const currentPassword = String(this.form.currentPassword || '');
    const newPassword = String(this.form.newPassword || '');
    const confirmPassword = String(this.form.confirmPassword || '');

    if (!currentPassword || !newPassword || !confirmPassword) {
      window.alert(this.translate.instant('account.password.required'));
      return;
    }
    if (newPassword !== confirmPassword) {
      window.alert(this.translate.instant('account.password.mismatch'));
      return;
    }
    if (newPassword.length < 6) {
      window.alert(this.translate.instant('account.password.tooShort'));
      return;
    }

    this.saving = true;
    try {
      await this.auth.updatePassword(currentPassword, newPassword);
      window.alert(this.translate.instant('account.password.updated'));
      this.router.navigateByUrl('/tabs/account', { replaceUrl: true });
    } catch (e: any) {
      const msg = e?.error?.error?.message || this.translate.instant('account.password.updateFail');
      window.alert(msg);
    } finally {
      this.saving = false;
    }
  }
}
