import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';

import { ReferralPageRoutingModule } from './referral-routing.module';
import { ReferralPage } from './referral.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, TranslateModule, ReferralPageRoutingModule],
  declarations: [ReferralPage],
})
export class ReferralPageModule {}
