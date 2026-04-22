import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CityToursPage } from './city-tours.page';

const routes: Routes = [
  {
    path: '',
    component: CityToursPage,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CityToursPageRoutingModule {}

