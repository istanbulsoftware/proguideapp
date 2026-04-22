import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';

import { ContentViewPageRoutingModule } from './content-view-routing.module';
import { ContentViewPage } from './content-view.page';

@NgModule({
  imports: [CommonModule, IonicModule, TranslateModule, ContentViewPageRoutingModule],
  declarations: [ContentViewPage],
})
export class ContentViewPageModule {}
