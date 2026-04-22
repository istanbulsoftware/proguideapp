import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { ActivityDetailPageRoutingModule } from './activity-detail-routing.module';
import { ActivityDetailPage } from './activity-detail.page';

@NgModule({
  imports: [CommonModule, IonicModule, ActivityDetailPageRoutingModule],
  declarations: [ActivityDetailPage],
})
export class ActivityDetailPageModule {}

