import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';
import { CarSearchPageRoutingModule } from './car-search-routing.module';
import { CarSearchPage } from './car-search.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    TranslateModule,
    CarSearchPageRoutingModule
  ],
  declarations: [CarSearchPage]
})
export class CarSearchPageModule {}
