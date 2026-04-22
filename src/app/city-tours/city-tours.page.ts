import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { firstValueFrom } from 'rxjs';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { detectAppLang, resolveLocalizedText, type LocalizedText, type AppLang } from '../core/i18n/localized-text';

type PlaceItem = {
  _id: string;
  city: string;
  town?: string;
  title: LocalizedText;
  description?: LocalizedText;
  imageUrl?: string;
  visitDurationMinutes: number;
};

@Component({
  selector: 'app-city-tours',
  templateUrl: './city-tours.page.html',
  styleUrls: ['./city-tours.page.scss'],
  standalone: false,
})
export class CityToursPage implements OnInit {
  loading = false;
  error = '';

  city = '';
  town = '';

  items: PlaceItem[] = [];
  selectedIds = new Set<string>();

  private apiBase = getApiBaseUrl();

  private readonly labels: Record<string, Record<AppLang, string>> = {
    pageTitle: { tr: 'Sehir Turlari', en: 'City Tours', de: 'Stadttouren', ru: '????????? ????' },
    selectHint: { tr: 'Gezmek istediginiz yerleri secin', en: 'Select places you want to visit', de: 'Waehlen Sie Orte aus, die Sie besuchen moechten', ru: '???????? ?????, ??????? ?????? ????????' },
    refresh: { tr: 'Yenile', en: 'Refresh', de: 'Aktualisieren', ru: '????????' },
    empty: { tr: 'Bu sehir icin henuz gezilecek yer eklenmemis.', en: 'No places added for this city yet.', de: 'Fuer diese Stadt wurden noch keine Orte hinzugefuegt.', ru: '??? ????? ?????? ???? ??? ????.' },
    remove: { tr: 'Kaldir', en: 'Remove', de: 'Entfernen', ru: '??????' },
    select: { tr: 'Sec', en: 'Select', de: 'Auswaehlen', ru: '???????' },
    selectedSummary: { tr: 'yer secildi', en: 'places selected', de: 'Orte ausgewaehlt', ru: '???? ???????' },
    total: { tr: 'Toplam', en: 'Total', de: 'Gesamt', ru: '?????' },
    createTour: { tr: 'TURU OLUSTUR', en: 'CREATE TOUR', de: 'TOUR ERSTELLEN', ru: '??????? ???' },
    cityRequiredTitle: { tr: 'Sehir secin', en: 'Select city', de: 'Stadt auswaehlen', ru: '???????? ?????' },
    cityRequiredText: { tr: 'Lutfen once sehir secimi yapin.', en: 'Please select city first.', de: 'Bitte waehlen Sie zuerst eine Stadt.', ru: '??????? ???????? ?????.' },
    placeRequiredTitle: { tr: 'Yer secin', en: 'Select places', de: 'Orte auswaehlen', ru: '???????? ?????' },
    placeRequiredText: { tr: 'En az 1 yer secmelisiniz.', en: 'You must select at least one place.', de: 'Sie muessen mindestens einen Ort waehlen.', ru: '???????? ??????? ???? ?????.' },
    tourCreatedTitle: { tr: 'Tur olusturuldu', en: 'Tour created', de: 'Tour erstellt', ru: '??? ??????' },
    goReservation: { tr: 'Rezervasyona git', en: 'Go to reservation', de: 'Zur Reservierung', ru: '?? ??????????????' },
    errorTitle: { tr: 'Hata', en: 'Error', de: 'Fehler', ru: '??????' },
    createFail: { tr: 'Tur olusturulamadi.', en: 'Could not create tour.', de: 'Tour konnte nicht erstellt werden.', ru: '?? ??????? ??????? ???.' },
    loading: { tr: 'Yukleniyor...', en: 'Loading...', de: 'Wird geladen...', ru: '????????...' },
  };

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit() {
    this.loadLocation();
    this.load();
  }

  t(v: LocalizedText | any) {
    return resolveLocalizedText(v, this.currentLang());
  }

  ui(key: string) {
    return this.labels[key]?.[this.currentLang()] || this.labels[key]?.tr || '';
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  loadLocation() {
    try {
      this.city = String(localStorage.getItem('SELECTED_CITY') || '').trim();
      this.town = String(localStorage.getItem('SELECTED_TOWN') || '').trim();
    } catch {
      this.city = '';
      this.town = '';
    }
  }

  async load() {
    this.loading = true;
    this.error = '';
    this.items = [];
    this.selectedIds = new Set<string>();

    try {
      let params = new HttpParams().set('limit', '200').set('lang', this.currentLang());
      if (this.city) params = params.set('city', this.city);
      if (this.city && this.town) params = params.set('town', this.town);

      const resp: any = await firstValueFrom(this.http.get(`${this.apiBase}/places`, { params }));
      this.items = resp?.data?.items || [];
    } catch (err: any) {
      this.error = err?.error?.error?.message || this.ui('createFail');
    } finally {
      this.loading = false;
    }
  }

  isSelected(id: string) {
    return this.selectedIds.has(id);
  }

  toggleSelect(it: PlaceItem) {
    const id = String(it?._id || '').trim();
    if (!id) return;
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  selectedCount() {
    return this.selectedIds.size;
  }

  totalMinutes() {
    const set = this.selectedIds;
    return this.items
      .filter((x) => set.has(String(x._id)))
      .reduce((sum, x) => sum + Math.max(0, Number(x.visitDurationMinutes || 0)), 0);
  }

  formatDuration(mins: number) {
    const m = Math.max(0, Number(mins || 0));
    if (m < 60) return `${m} dk`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h} sa ${r} dk` : `${h} sa`;
  }

  async createTour() {
    if (!this.city) {
      await Swal.fire({ icon: 'error', title: this.ui('cityRequiredTitle'), heightAuto: false, text: this.ui('cityRequiredText'), confirmButtonText: 'OK' });
      return;
    }
    if (!this.selectedIds.size) {
      await Swal.fire({ icon: 'error', title: this.ui('placeRequiredTitle'), heightAuto: false, text: this.ui('placeRequiredText'), confirmButtonText: 'OK' });
      return;
    }

    const payload = {
      city: this.city,
      town: this.town || undefined,
      placeIds: Array.from(this.selectedIds),
    };

    try {
      const resp: any = await firstValueFrom(this.http.post(`${this.apiBase}/tours`, payload));
      const code = String(resp?.data?.code || '').trim();
      if (!code) throw new Error('code missing');
      try {
        localStorage.setItem('LAST_TOUR_CODE', code);
      } catch {
        // ignore
      }

      await Swal.fire({
        icon: 'success',
        title: this.ui('tourCreatedTitle'),
        heightAuto: false,
        text: `Kod: ${code}`,
        confirmButtonText: this.ui('goReservation'),
      });

      this.router.navigate(['/reservation', 'tour', code]);
    } catch (err: any) {
      const msg = err?.error?.error?.message || this.ui('createFail');
      await Swal.fire({ icon: 'error', title: this.ui('errorTitle'), heightAuto: false, text: msg, confirmButtonText: 'OK' });
    }
  }

  private currentLang(): AppLang {
    return detectAppLang();
  }
}
