import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';
import { TransferResultsPageRoutingModule } from './transfer-results-routing.module';
import { TransferResultsPage } from './transfer-results.page';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    TranslateModule,
    TransferResultsPageRoutingModule
  ],
  declarations: [TransferResultsPage]
})
export class TransferResultsPageModule {}
