import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';

import { AccountPageRoutingModule } from './account-routing.module';
import { AccountPage } from './account.page';
import { AccountEditPage } from './account-edit.page';
import { AccountPasswordPage } from './account-password.page';
import { AccountPointsPage } from './account-points.page';
import { AccountFavoritesPage } from './account-favorites.page';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, TranslateModule, AccountPageRoutingModule],
  declarations: [AccountPage, AccountEditPage, AccountPasswordPage, AccountPointsPage, AccountFavoritesPage],
})
export class AccountPageModule {}
