import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { SupportPage } from './support.page';
import { SupportDetailPage } from './support-detail.page';

const routes: Routes = [
  {
    path: '',
    component: SupportPage,
  },
  {
    path: ':id',
    component: SupportDetailPage,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SupportPageRoutingModule {}
