import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';

import { SupportPageRoutingModule } from './support-routing.module';
import { SupportPage } from './support.page';
import { SupportDetailPage } from './support-detail.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, TranslateModule, SupportPageRoutingModule],
  declarations: [SupportPage, SupportDetailPage],
})
export class SupportPageModule {}
