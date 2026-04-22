import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';

import { AuthForgotPasswordPageRoutingModule } from './auth-forgot-password-routing.module';
import { AuthForgotPasswordPage } from './auth-forgot-password.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, TranslateModule, AuthForgotPasswordPageRoutingModule],
  declarations: [AuthForgotPasswordPage],
})
export class AuthForgotPasswordPageModule {}

