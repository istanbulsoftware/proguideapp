import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { TransferBookingPageRoutingModule } from './transfer-booking-routing.module';
import { TransferBookingPage } from './transfer-booking.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    TransferBookingPageRoutingModule
  ],
  declarations: [TransferBookingPage]
})
export class TransferBookingPageModule {}

