import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import Swal from 'sweetalert2';
import { firstValueFrom } from 'rxjs';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { detectAppLang, resolveLocalizedText, type AppLang } from '../core/i18n/localized-text';
import { PlacePrediction, TrPlaceSearch } from '../core/places/place-search';

type TargetType = 'business' | 'activity';
type TargetType2 = TargetType | 'tour';

@Component({
  selector: 'app-reservation',
  templateUrl: './reservation.page.html',
  styleUrls: ['./reservation.page.scss'],
  standalone: false,
})
export class ReservationPage {
  loading = false;
  saving = false;
  error = '';

  type: TargetType2 = 'business';
  slug = '';
  target: any = null;

  address = '';
  addressSuggestions: PlacePrediction[] = [];
  showAddressSuggestions = false;
  fullName = '';
  email = '';
  phone = '';
  roomNumber = '';
  moreInfo = '';
  date = '';
  time = '';
  pax = 2;

  private apiBase = getApiBaseUrl();
  private placeSearch = new TrPlaceSearch();
  private addressSearchTimer: any = null;

  private readonly labels: Record<string, Record<AppLang, string>> = {
    reservationTitleBusiness: { tr: 'Isletme Rezervasyonu', en: 'Business Reservation', de: 'Geschaeftsreservierung', ru: '???????????? ???????' },
    reservationTitleActivity: { tr: 'Aktivite Rezervasyonu', en: 'Activity Reservation', de: 'Aktivitaetsreservierung', ru: '???????????? ??????????' },
    reservationTitleTour: { tr: 'Tur Rezervasyonu', en: 'Tour Reservation', de: 'Tour-Reservierung', ru: '???????????? ????' },
    yourTour: { tr: 'Kendi Turun', en: 'Your Tour', de: 'Deine Tour', ru: '??? ???' },
    reservationDefault: { tr: 'Rezervasyon', en: 'Reservation', de: 'Reservierung', ru: '????????????' },
    address: { tr: 'Adres', en: 'Address', de: 'Adresse', ru: '?????' },
    fullName: { tr: 'Adiniz ve Soyadiniz', en: 'Full Name', de: 'Vollstaendiger Name', ru: '??? ? ???????' },
    email: { tr: 'E-posta', en: 'E-mail', de: 'E-Mail', ru: 'E-mail' },
    phone: { tr: 'Telefon Numarasi', en: 'Phone Number', de: 'Telefonnummer', ru: '????? ????????' },
    roomNumber: { tr: 'Oda Numarasi', en: 'Room Number', de: 'Zimmernummer', ru: '????? ???????' },
    moreInfo: { tr: 'Ek Bilgi', en: 'More Information', de: 'Weitere Informationen', ru: '?????????????? ??????????' },
    moreInfoPlaceholder: { tr: 'Aktivite veya ihtiyaclariniz hakkinda bilgi yazin', en: 'Write details about activity or your needs', de: 'Geben Sie Details zu Aktivitaet oder Bedarf ein', ru: '???????? ?????? ? ???? ??? ????? ????????????' },
    selectDate: { tr: 'Tarih Secin', en: 'Select Date', de: 'Datum waehlen', ru: '???????? ????' },
    selectTime: { tr: 'Saat', en: 'Time', de: 'Uhrzeit', ru: '?????' },
    pax: { tr: 'Kisi Sayisi', en: 'Guest Count', de: 'Personenzahl', ru: '?????????? ??????' },
    important: { tr: 'ONEMLI', en: 'IMPORTANT', de: 'WICHTIG', ru: '?????' },
    submit: { tr: 'REZERVASYON YAP', en: 'MAKE RESERVATION', de: 'RESERVIEREN', ru: '?????????????' },
    sending: { tr: 'Gonderiliyor...', en: 'Submitting...', de: 'Wird gesendet...', ru: '????????...' },
    infoMissingTitle: { tr: 'Eksik bilgi', en: 'Missing information', de: 'Fehlende Informationen', ru: '???????????? ??????' },
    infoMissingText: { tr: 'Lutfen gerekli alanlari doldurun.', en: 'Please fill required fields.', de: 'Bitte fuellen Sie die Pflichtfelder aus.', ru: '??????????, ????????? ???????????? ????.' },
    ok: { tr: 'Tamam', en: 'OK', de: 'OK', ru: '??' },
    createdTitle: { tr: 'Rezervasyon alindi', en: 'Reservation received', de: 'Reservierung erhalten', ru: '???????????? ????????' },
    createdText: { tr: 'Talebiniz alindi.', en: 'Your request has been received.', de: 'Ihre Anfrage wurde erhalten.', ru: '??? ?????? ???????.' },
    errorTitle: { tr: 'Hata', en: 'Error', de: 'Fehler', ru: '??????' },
    createFail: { tr: 'Rezervasyon olusturulamadi.', en: 'Could not create reservation.', de: 'Reservierung konnte nicht erstellt werden.', ru: '?? ??????? ??????? ????????????.' },
    importantDefaultTour: {
      tr: 'Tur rezervasyonunuz alindiktan sonra sizinle iletisime gecilecektir. Tur icerigi sectiginiz yerlere gore olusturulmustur.',
      en: 'After your tour reservation is received, we will contact you. The tour plan is built from your selected places.',
      de: 'Nach Erhalt Ihrer Tour-Reservierung kontaktieren wir Sie. Der Tourplan basiert auf Ihren ausgewaehlten Orten.',
      ru: '????? ????????? ???????????? ?? ???????? ? ????. ???? ???? ??????????? ?? ????????? ??????.',
    },
    importantDefault: {
      tr: 'Lutfen rezervasyon bilgilerinizi eksiksiz giriniz. Onay sureci icin e-posta/telefon uzerinden sizinle iletisime gecilebilir.',
      en: 'Please complete reservation details. We may contact you via e-mail/phone for confirmation.',
      de: 'Bitte geben Sie die Reservierungsdaten vollstaendig ein. Wir koennen Sie zur Bestaetigung per E-Mail/Telefon kontaktieren.',
      ru: '??????????, ????????? ?????? ????????????. ??? ????????????? ?? ????? ????????? ?? e-mail/????????.',
    },
  };

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {
    this.route.paramMap.subscribe((p) => {
      const t = (p.get('type') || '').trim();
      this.type = t === 'activity' ? 'activity' : (t === 'tour' ? 'tour' : 'business');
      this.slug = p.get('slug') || '';
      this.resetFormDefaults();
      this.loadTarget();
    });
  }

  resetFormDefaults() {
    const today = new Date();
    this.date = this.formatDate(today);
    this.time = '';
    this.pax = 2;
    this.address = '';
    this.addressSuggestions = [];
    this.showAddressSuggestions = false;
    this.roomNumber = '';
    this.moreInfo = '';
    this.error = '';
  }

  onAddressInput(value: string) {
    this.address = String(value || '');
    if (this.addressSearchTimer) clearTimeout(this.addressSearchTimer);
    const q = this.address.trim();
    if (q.length < 2) {
      this.addressSuggestions = [];
      this.showAddressSuggestions = false;
      return;
    }
    this.addressSearchTimer = setTimeout(async () => {
      const list = await this.placeSearch.search(q, { lang: this.currentLang(), country: 'tr' });
      if (q !== this.address.trim()) return;
      this.addressSuggestions = list;
      this.showAddressSuggestions = list.length > 0;
    }, 220);
  }

  onAddressFocus() {
    this.showAddressSuggestions = this.addressSuggestions.length > 0;
  }

  onAddressBlur() {
    setTimeout(() => {
      this.showAddressSuggestions = false;
    }, 120);
  }

  pickAddressSuggestion(ev: Event, item: PlacePrediction) {
    ev.preventDefault();
    this.address = item.description;
    this.showAddressSuggestions = false;
  }

  loadTarget() {
    if (!this.slug) return;
    this.loading = true;
    this.error = '';
    this.target = null;

    const params = new HttpParams().set('lang', this.currentLang());
    const url =
      this.type === 'activity'
        ? `${this.apiBase}/activities/${encodeURIComponent(this.slug)}`
        : (this.type === 'tour'
            ? `${this.apiBase}/tours/${encodeURIComponent(this.slug)}`
            : `${this.apiBase}/businesses/${encodeURIComponent(this.slug)}`);

    this.http.get(url, { params }).subscribe({
      next: (resp: any) => {
        this.target = resp?.data?.item || null;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error?.message || 'Kayit bulunamadi.';
      },
    });
  }

  titleText() {
    if (this.type === 'activity') return this.ui('reservationTitleActivity');
    if (this.type === 'tour') return this.ui('reservationTitleTour');
    return this.ui('reservationTitleBusiness');
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  heroImage() {
    const t = this.target || {};
    const cover = t?.coverImage?.url || t?.imageUrl || t?.photoUrl || t?.items?.[0]?.snapshot?.imageUrl || '';
    if (cover) return this.resolveUrl(cover);
    return 'https://images.unsplash.com/photo-1526481280695-3c687fd643ed?auto=format&fit=crop&w=1400&q=60';
  }

  importantText() {
    const t = this.target || {};
    const fromBusiness = this.text(t?.reservationSettings?.importantText);
    if (fromBusiness) return fromBusiness;

    const fromActivity = this.text(t?.infoText) || this.text(t?.meetingPoint);
    if (fromActivity) return fromActivity;

    if (this.type === 'tour') return this.ui('importantDefaultTour');
    return this.ui('importantDefault');
  }

  showTimeField() {
    return this.type !== 'activity';
  }

  decPax() {
    this.pax = Math.max(1, Number(this.pax || 1) - 1);
  }

  incPax() {
    this.pax = Math.min(50, Number(this.pax || 1) + 1);
  }

  canSubmit() {
    if (this.loading || this.saving) return false;
    if (!this.slug) return false;
    if (!String(this.fullName || '').trim()) return false;
    if (!String(this.email || '').trim()) return false;
    if (!String(this.phone || '').trim()) return false;
    if (!String(this.date || '').trim()) return false;
    if (this.showTimeField() && !String(this.time || '').trim()) return false;
    const pax = Number(this.pax || 0);
    if (!Number.isFinite(pax) || pax < 1 || pax > 50) return false;
    return true;
  }

  async submit() {
    if (!this.canSubmit()) {
      await Swal.fire({
        icon: 'error',
        title: this.ui('infoMissingTitle'),
        heightAuto: false,
        text: this.ui('infoMissingText'),
        confirmButtonText: this.ui('ok'),
      });
      return;
    }

    this.saving = true;
    try {
      const payload: any = {
        address: String(this.address || '').trim() || undefined,
        roomNumber: String(this.roomNumber || '').trim() || undefined,
        fullName: String(this.fullName || '').trim(),
        email: String(this.email || '').trim(),
        phone: String(this.phone || '').trim(),
        moreInfo: String(this.moreInfo || '').trim() || undefined,
        date: String(this.date || '').trim(),
        time: this.showTimeField() ? (String(this.time || '').trim() || undefined) : undefined,
        pax: Number(this.pax),
      };

      const url =
        this.type === 'activity'
          ? `${this.apiBase}/activities/${encodeURIComponent(this.slug)}/bookings`
          : (this.type === 'tour'
              ? `${this.apiBase}/tours/${encodeURIComponent(this.slug)}/reservations`
              : `${this.apiBase}/businesses/${encodeURIComponent(this.slug)}/reservations`);

      const resp: any = await firstValueFrom(this.http.post(url, payload));
      const code = resp?.data?.reservationCode || resp?.data?.bookingCode || '';

      await Swal.fire({
        icon: 'success',
        title: this.ui('createdTitle'),
        heightAuto: false,
        text: code ? `Kod: ${code}` : this.ui('createdText'),
        confirmButtonText: this.ui('ok'),
      });

      this.router.navigate(['/tabs/folder/inbox']);
    } catch (err: any) {
      const msg = err?.error?.error?.message || this.ui('createFail');
      await Swal.fire({ icon: 'error', title: this.ui('errorTitle'), heightAuto: false, text: msg, confirmButtonText: this.ui('ok') });
    } finally {
      this.saving = false;
    }
  }

  formatDate(d: any) {
    const dt = d ? new Date(d) : null;
    if (!dt || Number.isNaN(dt.getTime())) return '';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  text(value: any) {
    return resolveLocalizedText(value, this.currentLang()) || String(value || '').trim();
  }

  ui(key: string) {
    return this.labels[key]?.[this.currentLang()] || this.labels[key]?.tr || '';
  }

  private currentLang(): AppLang {
    return detectAppLang();
  }
}
