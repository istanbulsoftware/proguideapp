import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-account-edit',
  templateUrl: './account-edit.page.html',
  styleUrls: ['./account-edit.page.scss'],
  standalone: false,
})
export class AccountEditPage {
  loading = false;
  saving = false;
  form = {
    email: '',
    fullName: '',
    phone: '',
  };

  constructor(private auth: AuthService, private router: Router, private translate: TranslateService) {}

  ionViewWillEnter() {
    this.loadMe();
  }

  async loadMe() {
    this.loading = true;
    try {
      const me: any = await this.auth.getProfile();
      this.form.email = String(me?.email || '');
      this.form.fullName = String(me?.fullName || '');
      this.form.phone = String(me?.phone || '');
    } catch {
      this.form.email = '';
      this.form.fullName = '';
      this.form.phone = '';
    } finally {
      this.loading = false;
    }
  }

  async save() {
    if (this.saving) return;
    this.saving = true;
    try {
      await this.auth.updateProfile({
        email: String(this.form.email || '').trim(),
        fullName: String(this.form.fullName || '').trim(),
        phone: String(this.form.phone || '').trim(),
      });
      window.alert(this.translate.instant('account.edit.saved'));
      this.router.navigateByUrl('/tabs/account', { replaceUrl: true });
    } catch (e: any) {
      const msg = e?.error?.error?.message || this.translate.instant('account.edit.saveFail');
      window.alert(msg);
    } finally {
      this.saving = false;
    }
  }
}
