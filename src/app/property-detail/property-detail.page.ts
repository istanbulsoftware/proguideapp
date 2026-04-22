import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { detectAppLang, resolveLocalizedText } from '../core/i18n/localized-text';

@Component({
  selector: 'app-property-detail',
  templateUrl: './property-detail.page.html',
  styleUrls: ['./property-detail.page.scss'],
  standalone: false,
})
export class PropertyDetailPage {
  loading = false;
  error = '';
  slug = '';
  backUrl = '/tabs/properties';
  item: any = null;
  gallery: string[] = [];
  lightboxOpen = false;
  lightboxIndex = 0;
  lightboxScale = 1;
  private pinchStartDistance = 0;
  private pinchStartScale = 1;
  private swipeStartX = 0;
  private swipeStartY = 0;
  private swipeTracking = false;

  private apiBase = getApiBaseUrl();

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {
    this.route.paramMap.subscribe((p) => {
      const h = (history.state || {}) as any;
      const fromState = String(h?.backUrl || '').trim();
      if (fromState) this.backUrl = fromState;
      this.slug = p.get('slug') || '';
      this.load();
    });
  }

  load() {
    if (!this.slug) return;
    this.loading = true;
    this.error = '';
    this.item = null;
    this.gallery = [];

    this.http.get(`${this.apiBase}/properties/${encodeURIComponent(this.slug)}`).subscribe({
      next: (resp: any) => {
        this.item = resp?.data?.item || null;
        this.gallery = this.buildGallery(this.item);
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error?.message || 'Emlak yuklenemedi.';
      },
    });
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  private buildGallery(item: any) {
    const out: string[] = [];
    const cover = this.photoUrl(item?.coverImage);
    if (cover) out.push(cover);

    const list = Array.isArray(item?.gallery) ? item.gallery : [];
    for (const p of list) {
      const url = this.photoUrl(p);
      if (url && !out.includes(url)) out.push(url);
    }
    return out;
  }

  private photoUrl(value: any) {
    if (!value) return '';
    if (typeof value === 'string') return this.resolveUrl(value);
    const raw = value?.url || value?.path || value?.imageUrl || value?.src || '';
    return raw ? this.resolveUrl(raw) : '';
  }

  mainImage() {
    if (this.gallery.length) return this.gallery[0];
    return 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1400&q=60';
  }

  openGallery(index = 0) {
    if (!this.gallery.length) return;
    this.lightboxIndex = Math.min(Math.max(0, index), this.gallery.length - 1);
    this.lightboxScale = 1;
    this.lightboxOpen = true;
  }

  closeGallery() {
    this.lightboxOpen = false;
    this.lightboxScale = 1;
  }

  prevGalleryImage(ev?: Event) {
    ev?.stopPropagation();
    if (!this.gallery.length) return;
    this.lightboxIndex = (this.lightboxIndex - 1 + this.gallery.length) % this.gallery.length;
    this.lightboxScale = 1;
  }

  nextGalleryImage(ev?: Event) {
    ev?.stopPropagation();
    if (!this.gallery.length) return;
    this.lightboxIndex = (this.lightboxIndex + 1) % this.gallery.length;
    this.lightboxScale = 1;
  }

  onLightboxWheel(ev: WheelEvent) {
    ev.preventDefault();
    const delta = ev.deltaY > 0 ? -0.2 : 0.2;
    this.lightboxScale = this.clampScale(this.lightboxScale + delta);
  }

  onLightboxTouchStart(ev: TouchEvent) {
    if (ev.touches.length === 1) {
      this.swipeStartX = ev.touches[0].clientX;
      this.swipeStartY = ev.touches[0].clientY;
      this.swipeTracking = true;
      return;
    }
    if (ev.touches.length !== 2) return;
    this.swipeTracking = false;
    this.pinchStartDistance = this.touchDistance(ev.touches[0], ev.touches[1]);
    this.pinchStartScale = this.lightboxScale;
  }

  onLightboxTouchMove(ev: TouchEvent) {
    if (ev.touches.length === 1) {
      if (!this.swipeTracking || this.lightboxScale > 1.01) return;
      const dx = ev.touches[0].clientX - this.swipeStartX;
      const dy = ev.touches[0].clientY - this.swipeStartY;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 12) {
        ev.preventDefault();
      }
      return;
    }
    if (ev.touches.length !== 2) return;
    const dist = this.touchDistance(ev.touches[0], ev.touches[1]);
    if (!this.pinchStartDistance) return;
    const ratio = dist / this.pinchStartDistance;
    this.lightboxScale = this.clampScale(this.pinchStartScale * ratio);
    ev.preventDefault();
  }

  onLightboxTouchEnd(ev: TouchEvent) {
    if (this.swipeTracking && this.lightboxScale <= 1.01) {
      const touch = ev.changedTouches?.[0];
      if (touch) {
        const dx = touch.clientX - this.swipeStartX;
        const dy = touch.clientY - this.swipeStartY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) this.nextGalleryImage();
          else this.prevGalleryImage();
        }
      }
    }
    this.swipeTracking = false;
    this.pinchStartDistance = 0;
    this.pinchStartScale = this.lightboxScale;
  }

  resetLightboxZoom(ev?: Event) {
    ev?.stopPropagation();
    this.lightboxScale = 1;
  }

  private touchDistance(a: Touch, b: Touch) {
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
  }

  private clampScale(value: number) {
    return Math.min(4, Math.max(1, Number(value) || 1));
  }

  currencySymbol(c?: string) {
    const cur = String(c || 'TRY').toUpperCase();
    if (cur === 'TRY') return '\u20BA';
    if (cur === 'USD') return '$';
    if (cur === 'EUR') return '\u20AC';
    return cur;
  }

  bestPrice(it: any) {
    const monthly = Number(it?.priceMonthly || 0);
    const weekly = Number(it?.priceWeekly || 0);
    const daily = Number(it?.priceDaily || 0);
    return monthly || weekly || daily || 0;
  }

  locationText(it: any) {
    const city = String(it?.city || '').trim() || 'Sehir';
    const town = String(it?.town || '').trim();
    return town ? `${town} / ${city}` : city;
  }

  optionValue(keys: string[]) {
    const opts = Array.isArray(this.item?.options) ? this.item.options : [];
    for (const k of keys) {
      const hit = opts.find((o: any) => String(o?.key || '').toLowerCase() === k.toLowerCase());
      const v = hit?.value;
      if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return null;
  }

  beds() {
    return this.optionValue(['beds', 'bed', 'bedrooms', 'oda', 'room', 'rooms']);
  }

  baths() {
    return this.optionValue(['baths', 'bath', 'bathrooms', 'banyo']);
  }

  area() {
    return this.optionValue(['area', 'm2', 'sqm', 'squareMeters', 'metrekare']);
  }

  titleText() {
    return this.localizedField('title') || 'Property';
  }

  shortDescText() {
    return this.localizedField('shortDesc');
  }

  descriptionHtml() {
    return this.localizedField('description') || this.shortDescText() || 'Aciklama henuz eklenmedi.';
  }

  addressText() {
    return this.localizedField('address') || String(this.item?.address || '').trim();
  }

  priceLines() {
    const lines: Array<{ label: string; value: string }> = [];
    const cur = this.currencySymbol(this.item?.currency);
    if (this.item?.priceDaily) lines.push({ label: 'Gunluk', value: `${this.item.priceDaily} ${cur}` });
    if (this.item?.priceWeekly) lines.push({ label: 'Haftalik', value: `${this.item.priceWeekly} ${cur}` });
    if (this.item?.priceMonthly) lines.push({ label: 'Aylik', value: `${this.item.priceMonthly} ${cur}` });
    return lines;
  }

  visibleOptions() {
    const opts = Array.isArray(this.item?.options) ? this.item.options : [];
    return opts.filter((o: any) => o && o.label && o.value !== undefined && o.value !== null && String(o.value).trim() !== '');
  }

  optionText(value: any) {
    if (Array.isArray(value)) return value.join(', ');
    if (value === true) return 'Evet';
    if (value === false) return 'Hayir';
    return String(value ?? '');
  }

  private localizedField(key: 'title' | 'shortDesc' | 'description' | 'address') {
    const lang = detectAppLang();
    const translated = resolveLocalizedText(this.item?.translations?.[lang]?.[key], lang);
    if (translated) return translated;
    const tr = resolveLocalizedText(this.item?.translations?.tr?.[key], 'tr');
    if (tr) return tr;
    return String(this.item?.[key] || '').trim();
  }

  callOwner() {
    // Placeholder action
  }

  book() {
    // Placeholder action
  }

  goBack() {
    history.back();
  }
}
