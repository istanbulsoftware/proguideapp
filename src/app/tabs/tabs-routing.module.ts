import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { TabsPage } from './tabs.page';
import { authGuard } from '../core/auth/auth.guard';

const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'folder/:id',
        loadChildren: () => import('../folder/folder.module').then(m => m.FolderPageModule),
      },
      {
        path: 'home',
        redirectTo: 'folder/inbox',
        pathMatch: 'full',
      },
      {
        path: 'activities',
        loadChildren: () => import('../activity-list/activity-list.module').then(m => m.ActivityListPageModule),
      },
      {
        path: 'properties',
        loadChildren: () => import('../property-list/property-list.module').then(m => m.PropertyListPageModule),
      },
      {
        path: 'businesses',
        loadChildren: () => import('../business-list/business-list.module').then(m => m.BusinessListPageModule),
      },
      {
        path: 'favorites',
        canActivate: [authGuard],
        loadChildren: () => import('../favorites/favorites.module').then(m => m.FavoritesPageModule),
      },
      {
        path: 'support',
        canActivate: [authGuard],
        loadChildren: () => import('../support/support.module').then(m => m.SupportPageModule),
      },
      {
        path: 'my-reservations',
        canActivate: [authGuard],
        loadChildren: () => import('../my-reservations/my-reservations.module').then(m => m.MyReservationsPageModule),
      },
      {
        path: 'account',
        canActivate: [authGuard],
        loadChildren: () => import('../account/account.module').then(m => m.AccountPageModule),
      },
      {
        path: '',
        redirectTo: 'folder/inbox',
        pathMatch: 'full',
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TabsPageRoutingModule {}
