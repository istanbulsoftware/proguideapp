import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { BusinessDetailPageRoutingModule } from './business-detail-routing.module';
import { BusinessDetailPage } from './business-detail.page';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    BusinessDetailPageRoutingModule
  ],
  declarations: [BusinessDetailPage]
})
export class BusinessDetailPageModule {}

