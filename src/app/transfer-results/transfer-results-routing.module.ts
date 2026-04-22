import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TransferResultsPage } from './transfer-results.page';

const routes: Routes = [
  {
    path: '',
    component: TransferResultsPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TransferResultsPageRoutingModule {}
