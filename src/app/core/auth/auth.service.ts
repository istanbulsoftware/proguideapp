import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { getApiBaseUrl } from '../api/api';

const TOKEN_KEY = 'PG_TOKEN';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiBase = getApiBaseUrl();

  constructor(private http: HttpClient) {}

  getToken(): string {
    try {
      return String(localStorage.getItem(TOKEN_KEY) || '');
    } catch {
      return '';
    }
  }

  setToken(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, String(token || ''));
    } catch {
      // ignore
    }
  }

  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
  }

  logout() {
    this.clear();
  }

  async register(email: string, password: string, fullName?: string) {
    const payload = { email, password, fullName };
    const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/auth/register`, payload));
    const token = String(resp?.data?.token || '').trim();
    if (token) this.setToken(token);
    return token;
  }

  async login(email: string, password: string) {
    const payload = { email, password };
    const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/auth/login`, payload));
    const token = String(resp?.data?.token || '').trim();
    if (token) this.setToken(token);
    return token;
  }

  async sendForgotPasswordCode(email: string) {
    const payload = { email };
    const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/auth/forgot-password/send-code`, payload));
    return resp?.data || null;
  }

  async forgotPassword(email: string, code: string, newPassword: string) {
    const payload = { email, code, newPassword };
    const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/auth/forgot-password/reset`, payload));
    return resp?.data || null;
  }

  async me() {
    const resp: any = await firstValueFrom(this.http.get(`${this.apiBase}/me`));
    return resp?.data?.user || null;
  }

  async getProfile() {
    const resp: any = await firstValueFrom(this.http.get(`${this.apiBase}/me/profile`));
    return resp?.data?.user || null;
  }

  async updateProfile(payload: { email?: string; fullName?: string; phone?: string }) {
    const resp: any = await firstValueFrom(this.http.put(`${this.apiBase}/me/profile`, payload));
    return resp?.data?.user || null;
  }

  async updatePassword(currentPassword: string, newPassword: string) {
    const payload = { currentPassword, newPassword };
    const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/me/password`, payload));
    return resp?.data || null;
  }

  async applyReferral(code: string) {
    const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/me/referral`, { code }));
    return resp?.data || null;
  }
}
