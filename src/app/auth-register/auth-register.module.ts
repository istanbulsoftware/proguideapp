import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';

import { AuthRegisterPageRoutingModule } from './auth-register-routing.module';
import { AuthRegisterPage } from './auth-register.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, TranslateModule, AuthRegisterPageRoutingModule],
  declarations: [AuthRegisterPage],
})
export class AuthRegisterPageModule {}
