import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { ActivityListPageRoutingModule } from './activity-list-routing.module';
import { ActivityListPage } from './activity-list.page';

@NgModule({
  imports: [CommonModule, IonicModule, ActivityListPageRoutingModule],
  declarations: [ActivityListPage],
})
export class ActivityListPageModule {}

