import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TransferBookingPage } from './transfer-booking.page';

const routes: Routes = [
  {
    path: '',
    component: TransferBookingPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TransferBookingPageRoutingModule {}

