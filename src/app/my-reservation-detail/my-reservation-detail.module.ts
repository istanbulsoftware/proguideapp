import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';

import { MyReservationDetailPageRoutingModule } from './my-reservation-detail-routing.module';
import { MyReservationDetailPage } from './my-reservation-detail.page';

@NgModule({
  imports: [CommonModule, IonicModule, TranslateModule, MyReservationDetailPageRoutingModule],
  declarations: [MyReservationDetailPage],
})
export class MyReservationDetailPageModule {}
