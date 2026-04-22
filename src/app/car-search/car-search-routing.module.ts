import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CarSearchPage } from './car-search.page';

const routes: Routes = [
  {
    path: '',
    component: CarSearchPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CarSearchPageRoutingModule {}
