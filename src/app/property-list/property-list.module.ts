import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { PropertyListPageRoutingModule } from './property-list-routing.module';
import { PropertyListPage } from './property-list.page';

@NgModule({
  imports: [CommonModule, IonicModule, PropertyListPageRoutingModule],
  declarations: [PropertyListPage],
})
export class PropertyListPageModule {}

