import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { AccountPage } from './account.page';
import { AccountEditPage } from './account-edit.page';
import { AccountPasswordPage } from './account-password.page';
import { AccountPointsPage } from './account-points.page';
import { AccountFavoritesPage } from './account-favorites.page';

const routes: Routes = [
  {
    path: '',
    component: AccountPage,
  },
  {
    path: 'edit',
    component: AccountEditPage,
  },
  {
    path: 'password',
    component: AccountPasswordPage,
  },
  {
    path: 'points',
    component: AccountPointsPage,
  },
  {
    path: 'favorites',
    component: AccountFavoritesPage,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AccountPageRoutingModule {}
