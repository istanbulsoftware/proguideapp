import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'tabs/folder/inbox',
    pathMatch: 'full'
  },
  {
    path: 'tabs',
    loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule)
  },
  {
    path: 'folder/:id',
    loadChildren: () => import('./folder/folder.module').then( m => m.FolderPageModule)
  },
  {
    path: 'login',
    loadChildren: () => import('./auth-login/auth-login.module').then(m => m.AuthLoginPageModule)
  },
  {
    path: 'register',
    loadChildren: () => import('./auth-register/auth-register.module').then(m => m.AuthRegisterPageModule)
  },
  {
    path: 'forgot-password',
    loadChildren: () => import('./auth-forgot-password/auth-forgot-password.module').then(m => m.AuthForgotPasswordPageModule)
  },
  {
    path: 'referral',
    loadChildren: () => import('./referral/referral.module').then(m => m.ReferralPageModule)
  },
  {
    path: 'car-search',
    loadChildren: () => import('./car-search/car-search.module').then(m => m.CarSearchPageModule)
  },
  {
    path: 'transfer-results',
    loadChildren: () => import('./transfer-results/transfer-results.module').then(m => m.TransferResultsPageModule)
  },
  {
    path: 'transfer-booking',
    loadChildren: () => import('./transfer-booking/transfer-booking.module').then(m => m.TransferBookingPageModule)
  },
  {
    path: 'car-booking',
    loadChildren: () => import('./car-booking/car-booking.module').then(m => m.CarBookingPageModule)
  },
  {
    path: 'businesses',
    loadChildren: () => import('./business-list/business-list.module').then(m => m.BusinessListPageModule)
  },
  {
    path: 'business/:slug',
    loadChildren: () => import('./business-detail/business-detail.module').then(m => m.BusinessDetailPageModule)
  },
  {
    path: 'activities',
    loadChildren: () => import('./activity-list/activity-list.module').then(m => m.ActivityListPageModule)
  },
  {
    path: 'properties',
    loadChildren: () => import('./property-list/property-list.module').then(m => m.PropertyListPageModule)
  },
  {
    path: 'activity/:slug',
    loadChildren: () => import('./activity-detail/activity-detail.module').then(m => m.ActivityDetailPageModule)
  },
  {
    path: 'property/:slug',
    loadChildren: () => import('./property-detail/property-detail.module').then(m => m.PropertyDetailPageModule)
  },
  {
    path: 'city-tours',
    loadChildren: () => import('./city-tours/city-tours.module').then(m => m.CityToursPageModule)
  },
  {
    path: 'tour/:code',
    loadChildren: () => import('./tour-detail/tour-detail.module').then(m => m.TourDetailPageModule)
  },
  {
    path: 'reservation/:type/:slug',
    loadChildren: () => import('./reservation/reservation.module').then(m => m.ReservationPageModule)
  },
  {
    path: 'my-reservation/:type/:code',
    loadChildren: () => import('./my-reservation-detail/my-reservation-detail.module').then(m => m.MyReservationDetailPageModule)
  },
  {
    path: 'content/:slug',
    loadChildren: () => import('./content-view/content-view.module').then(m => m.ContentViewPageModule)
  }
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule {}
