import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = String(auth.getToken() || '').trim();
  if (token) return true;

  return router.createUrlTree(['/login'], {
    queryParams: { redirect: state.url || '/tabs/home' },
  });
};

