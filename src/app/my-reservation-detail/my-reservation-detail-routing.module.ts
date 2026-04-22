import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MyReservationDetailPage } from './my-reservation-detail.page';

const routes: Routes = [
  {
    path: '',
    component: MyReservationDetailPage,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MyReservationDetailPageRoutingModule {}

