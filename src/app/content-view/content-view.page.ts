import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { getApiBaseUrl } from '../core/api/api';
import { detectAppLang, resolveLocalizedText } from '../core/i18n/localized-text';

@Component({
  selector: 'app-content-view',
  templateUrl: './content-view.page.html',
  styleUrls: ['./content-view.page.scss'],
  standalone: false,
})
export class ContentViewPage {
  loading = false;
  error = '';
  title = '';
  html = '';

  private apiBase = getApiBaseUrl();

  constructor(private route: ActivatedRoute, private http: HttpClient, private translate: TranslateService) {}

  ionViewWillEnter() {
    const slug = String(this.route.snapshot.paramMap.get('slug') || '').trim();
    if (!slug) {
      this.error = this.translate.instant('content.notFound');
      return;
    }
    this.load(slug);
  }

  load(slug: string) {
    this.loading = true;
    this.error = '';
    const params = new HttpParams().set('lang', detectAppLang());

    this.http.get(`${this.apiBase}/contents/${encodeURIComponent(slug)}`, { params }).subscribe({
      next: (resp: any) => {
        console.log(resp);
        
        const item = resp?.data?.item || {};
        const firstItem = (item?.items || [])[0] || {};

        this.title =
          resolveLocalizedText(item?.title, detectAppLang()) ||
          slug;

        this.html =
          resolveLocalizedText(item?.description, detectAppLang()) ||
          resolveLocalizedText(firstItem?.content, detectAppLang()) ||
          '';

        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = this.translate.instant('content.loadFail');
      },
    });
  }
}
