import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { getApiBaseUrl } from '../api/api';

export type FavoriteType = 'activity' | 'business';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private apiBase = getApiBaseUrl();

  constructor(private http: HttpClient) {}

  async toggle(type: FavoriteType, slug: string) {
    const payload = { type, slug: String(slug || '').trim() };
    const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/me/favorites/toggle`, payload));
    return resp?.data || null;
  }

  async list(type: 'all' | FavoriteType = 'all') {
    const resp: any = await firstValueFrom(this.http.get(`${this.apiBase}/me/favorites/items`, { params: { type } as any }));
    return resp?.data || { activities: [], businesses: [], totals: { activities: 0, businesses: 0 } };
  }
}
