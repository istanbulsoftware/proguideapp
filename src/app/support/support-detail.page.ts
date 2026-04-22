import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { getApiBaseUrl } from '../core/api/api';

@Component({
  selector: 'app-support-detail',
  templateUrl: './support-detail.page.html',
  styleUrls: ['./support-detail.page.scss'],
  standalone: false,
})
export class SupportDetailPage {
  loading = false;
  sending = false;
  item: any = null;
  newMessage = '';
  private apiBase = getApiBaseUrl();

  constructor(private route: ActivatedRoute, private http: HttpClient, private translate: TranslateService) {}

  ionViewWillEnter() {
    this.load();
  }

  load() {
    const id = String(this.route.snapshot.paramMap.get('id') || '').trim();
    if (!id) {
      this.item = null;
      return;
    }

    this.loading = true;
    this.http.get(`${this.apiBase}/me/support-tickets/${id}`).subscribe({
      next: (resp: any) => {
        this.item = resp?.data?.item || null;
        this.loading = false;
        if (this.item?.status === 'answered' && this.item?.hasUnreadAnswer) {
          this.markSeen(id);
        }
      },
      error: () => {
        this.item = null;
        this.loading = false;
      },
    });
  }

  sendMessage() {
    const id = String(this.route.snapshot.paramMap.get('id') || '').trim();
    if (!id) return;

    const message = String(this.newMessage || '').trim();
    if (message.length < 1) {
      window.alert(this.translate.instant('support.validation.emptyMessage'));
      return;
    }

    this.sending = true;
    this.http.post(`${this.apiBase}/me/support-tickets/${id}/message`, { message }).subscribe({
      next: (resp: any) => {
        this.item = resp?.data?.item || this.item;
        this.newMessage = '';
        this.sending = false;
      },
      error: (e) => {
        this.sending = false;
        const msg = e?.error?.error?.message || this.translate.instant('support.validation.sendFail');
        window.alert(msg);
      },
    });
  }

  markSeen(id: string) {
    this.http.post(`${this.apiBase}/me/support-tickets/${id}/seen`, {}).subscribe({
      next: () => {
        if (this.item) this.item.hasUnreadAnswer = false;
      },
      error: () => {},
    });
  }

  statusText() {
    return String(this.item?.status || '').trim() === 'answered'
      ? this.translate.instant('support.status.answered')
      : this.translate.instant('support.status.waiting');
  }

  senderLabel(message: any) {
    return String(message?.senderType || '').trim() === 'admin'
      ? this.translate.instant('support.detail.team')
      : this.translate.instant('support.detail.you');
  }

  isAdminMessage(message: any) {
    return String(message?.senderType || '').trim() === 'admin';
  }

  orderedMessages() {
    const messages = Array.isArray(this.item?.messages) ? [...this.item.messages] : [];
    return messages.sort((first: any, second: any) => {
      const firstTime = new Date(first?.createdAt || 0).getTime();
      const secondTime = new Date(second?.createdAt || 0).getTime();
      return secondTime - firstTime;
    });
  }

  formatDate(value: any) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return '-';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d} ${h}:${min}`;
  }
}
