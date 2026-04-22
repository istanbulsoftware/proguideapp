import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { getApiBaseUrl, resolvePublicUrl } from '../core/api/api';
import { detectAppLang, resolveLocalizedText, type LocalizedText } from '../core/i18n/localized-text';

@Component({
  selector: 'app-folder',
  templateUrl: './folder.page.html',
  styleUrls: ['./folder.page.scss'],
  standalone: false,
})
export class FolderPage implements OnInit, OnDestroy {
  public folder!: string;
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  private translate = inject(TranslateService);
  private apiBase = getApiBaseUrl();
  private readonly defaultCitySlug = 'alanya';

  logoSrc = 'assets/logo.jpg';
  logoFailed = false;

  homeIcons: any[] = [];
  categoryCards: any[] = [];
  nearby: any[] = [];

  activeTab: 'transfer' | 'car' = 'transfer';

  transferFromText = '';
  transferToText = '';
  transferDate = '';
  transferTime = '';
  transferPax = 1;
  transferSearching = false;
  transferError = '';

  carCityText = '';
  carCityProvinceText = '';
  carDate = '';
  carTime = '';
  private carCityQueryText = '';

  private transferFromPlace: any = null;
  private transferToPlace: any = null;

  modalOpen = false;
  modalMode: 'transferFrom' | 'transferTo' | 'carCity' = 'transferFrom';
  modalTitle = '';
  modalPlaceholder = '';
  searchQuery = '';
  modalResults: Array<{ description: string; place_id: string }> = [];
  searchLoading = false;

  private autocompleteService: any = null;
  private sessionToken: any = null;

  // Car city picker (our dataset)
  citiesLoading = false;
  cities: any[] = [];
  carPickerStage: 'city' | 'town' = 'city';
  selectedCity: any = null;
  carPickerList: any[] = [];
  selectedDistrict: any = null;
  // Location side panel
  locationPanelOpen = false;
  coveredCities: any[] = [];
  coveredLoading = false;
  coveredSelectedCity: any = null;
  coveredDestinations: Array<{ city: any; district?: any; name: string; coverImage?: any }> = [];
  // Nearby data
  nearbyBusinesses: any[] = [];
  nearbyActivities: any[] = [];
  nearbyBusinessesLoading = false;
  nearbyActivitiesLoading = false;
  private langSub?: Subscription;

  t(value: LocalizedText | any) {
    return resolveLocalizedText(value, detectAppLang());
  }

  text(value: any) {
    return resolveLocalizedText(value, detectAppLang()) || String(value || '').trim();
  }

  textFrom(item: any, field: string) {
    const lang = this.currentLang();
    const fromTranslations = resolveLocalizedText(item?.translations?.[lang]?.[field], lang);
    if (fromTranslations) return fromTranslations;

    const suffix =
      lang === 'tr' ? 'Tr' :
      lang === 'en' ? 'En' :
      lang === 'de' ? 'De' :
      'Ru';
    const altKey = `${field}${suffix}`;
    const fromSuffixed = String(item?.[altKey] || '').trim();
    if (fromSuffixed) return fromSuffixed;

    return resolveLocalizedText(item?.[field], lang) || String(item?.[field] || '').trim();
  }

  ngOnInit() {
    this.folder = this.activatedRoute.snapshot.paramMap.get('id') as string;
    this.loadHome();
    this.ensureCitiesLoaded();
    this.ensureCoveredCitiesLoaded();
    this.langSub = this.translate.onLangChange.subscribe(() => {
      this.loadHome();
      this.fetchCityBusinesses();
      this.fetchCityActivities();
    });
  }

  ngOnDestroy() {
    this.langSub?.unsubscribe();
  }

  loadHome() {
    const params = new URLSearchParams({ lang: this.currentLang() });
    this.http.get(`${this.apiBase}/home-settings?${params.toString()}`).subscribe((resp: any) => {
      const item = resp?.data?.item || {};
      this.homeIcons = item.iconGrid || [];
      this.categoryCards = item.categoryCards || [];
    });
  }

  setTab(tab: 'transfer' | 'car') {
    this.activeTab = tab;
  }

  onLogoError() {
    this.logoFailed = true;
  }

  openBusiness(it: any) {
    const slug = (it?.slug || '').trim();
    if (!slug) return;
    this.router.navigate(['/business', encodeURIComponent(slug)]);
  }

  openActivity(it: any) {
    const slug = (it?.slug || '').trim();
    if (!slug) return;
    this.router.navigate(['/activity', encodeURIComponent(slug)]);
  }

  openBusinessList() {
    const city = String(this.selectedCity?.name || '').trim();
    const town = String(this.selectedDistrict?.name || '').trim();
    this.router.navigate(['/businesses'], {
      queryParams: {
        ...(city ? { city } : {}),
        ...(town && town !== 'Merkez' ? { town } : {}),
      },
    });
  }

  openActivityList() {
    const city = String(this.selectedCity?.name || '').trim();
    const town = String(this.selectedDistrict?.name || '').trim();
    this.router.navigate(['/activities'], {
      queryParams: {
        ...(city ? { city } : {}),
        ...(town && town !== 'Merkez' ? { town } : {}),
      },
    });
  }

  openHomeLink(url?: string) {
    const link = String(url || '').trim();
    if (!link) return;

    // external
    if (/^(https?:\/\/|mailto:|tel:)/i.test(link)) {
      window.open(link, '_blank');
      return;
    }

    // internal
    if (link.startsWith('/')) {
      this.router.navigateByUrl(link);
      return;
    }

    // fallback: treat as https host/path
    window.open(`https://${link.replace(/^\/+/, '')}`, '_blank');
  }

  openModal(mode: 'transferFrom' | 'transferTo' | 'carCity') {
    this.modalMode = mode;
    this.modalOpen = true;
    this.searchQuery = '';
    this.modalResults = [];
    this.searchLoading = false;

    if (mode === 'transferFrom') {
      this.modalTitle = this.translate.instant('folder.modal.selectFromTitle');
      this.modalPlaceholder = this.translate.instant('folder.modal.selectFromPlaceholder');
    } else if (mode === 'transferTo') {
      this.modalTitle = this.translate.instant('folder.modal.selectToTitle');
      this.modalPlaceholder = this.translate.instant('folder.modal.selectToPlaceholder');
    } else {
      this.modalTitle = this.translate.instant('folder.modal.selectCityTitle');
      this.modalPlaceholder = this.translate.instant('folder.modal.selectCityPlaceholder');
      this.openCarPicker();
    }

    if (mode !== 'carCity') this.ensurePlaces();
  }

  closeModal() {
    this.modalOpen = false;
  }

  private ensurePlaces() {
    const g = (window as any).google;
    if (!g?.maps?.places) {
      setTimeout(() => this.ensurePlaces(), 400);
      return;
    }
    if (!this.autocompleteService) {
      this.autocompleteService = new g.maps.places.AutocompleteService();
    }
    try {
      this.sessionToken = new g.maps.places.AutocompleteSessionToken();
    } catch {
      this.sessionToken = null;
    }
  }

  onSearchChange(value: string) {
    this.searchQuery = value;
    if (this.modalMode === 'carCity') {
      this.searchLoading = false;
      this.filterCarPicker(value);
      return;
    }
    const trimmed = (value || '').trim();
    if (!this.autocompleteService || !this.sessionToken) {
      this.searchLoading = false;
      return;
    }
    if (!trimmed || trimmed.length < 2) {
      this.searchLoading = false;
      this.modalResults = [];
      return;
    }
    const baseRequest: any = {
      input: trimmed,
      sessionToken: this.sessionToken,
      componentRestrictions: { country: 'tr' },
      language: detectAppLang(),
    };

    this.searchLoading = true;
    Promise.all([
      this.fetchPredictions({ ...baseRequest, types: ['geocode'] }),
      this.fetchPredictions({ ...baseRequest, types: ['establishment'] }),
    ]).then(([geoPreds, estPreds]) => {
      this.searchLoading = false;
      const hotelPreds = estPreds.filter((p: any) => this.isHotelPrediction(p));
      const streetPreds = geoPreds.filter((p: any) => this.isStreetPrediction(p));
      const combined = [...streetPreds, ...geoPreds, ...hotelPreds];
      this.modalResults = this.toModalResults(combined);
    }).catch(() => {
      this.searchLoading = false;
      this.modalResults = [];
    });
  }

  private fetchPredictions(request: any): Promise<any[]> {
    const g = (window as any).google;
    return new Promise((resolve) => {
      this.autocompleteService.getPlacePredictions(request, (preds: any[], status: string) => {
        if (
          status === g?.maps?.places?.PlacesServiceStatus?.OK &&
          Array.isArray(preds) &&
          preds.length
        ) {
          resolve(preds);
          return;
        }
        resolve([]);
      });
    });
  }

  private isHotelPrediction(p: any): boolean {
    const types = Array.isArray(p?.types) ? p.types : [];
    if (types.includes('lodging')) return true;
    const text = String(p?.description || '').toLocaleLowerCase('tr-TR');
    return text.includes('hotel') || text.includes('otel');
  }

  private isStreetPrediction(p: any): boolean {
    const types = Array.isArray(p?.types) ? p.types : [];
    if (types.includes('route') || types.includes('street_address')) return true;
    const text = String(p?.description || '').toLocaleLowerCase('tr-TR');
    return text.includes(' sokak') || text.includes(' sk') || text.includes(' cadde') || text.includes(' cd');
  }

  private toModalResults(preds: any[]) {
    const seen = new Set<string>();
    const list: Array<{ description: string; place_id: string }> = [];
    for (const p of preds || []) {
      const placeId = String(p?.place_id || '').trim();
      const description = String(p?.description || '').trim();
      if (!placeId || !description || seen.has(placeId)) continue;
      seen.add(placeId);
      list.push({ description, place_id: placeId });
    }
    return list;
  }

  async selectPrediction(pred: { description: string; place_id: string }) {
    const g = (window as any).google;
    const PlaceCtor = g?.maps?.places?.Place;

    // Fallback: at least fill text even if details cannot be fetched.
    if (!PlaceCtor) {
      this.applyPickedPlace({ formatted_address: pred.description }, null);
      return;
    }

    try {
      const place = new PlaceCtor({ id: pred.place_id, requestedLanguage: detectAppLang() });
      await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });

      const formatted = place.formattedAddress || pred.description;
      const name = place.displayName || formatted;
      const loc = place.location || null;
      const picked = {
        name,
        formatted_address: formatted,
        geometry: loc ? { location: loc } : undefined,
      };

      this.applyPickedPlace(picked, loc);
    } catch {
      this.applyPickedPlace({ formatted_address: pred.description }, null);
    }
  }

  private applyPickedPlace(picked: any, _loc: any) {
    const text = picked?.formatted_address || picked?.name || '';
    if (this.modalMode === 'carCity') {
      this.carCityText = picked?.name || text;
    } else if (this.modalMode === 'transferFrom') {
      this.transferFromPlace = picked;
      this.transferFromText = text;
    } else {
      this.transferToPlace = picked;
      this.transferToText = text;
    }
    this.closeModal();
  }

  private getLatLng(place: any) {
    const loc = place?.geometry?.location;
    if (!loc) return null;
    const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
    const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  }

  private findNearestPoint(lat: number, lng: number) {
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
    return this.http.get(`${this.apiBase}/transfer-points/nearest?${params.toString()}`);
  }

  private findPointByQuery(q: string) {
    const params = new URLSearchParams({ q: q || '', limit: '1' });
    return this.http.get(`${this.apiBase}/transfer-points?${params.toString()}`);
  }

  private resolvePointForPlace(place: any, fallbackText: string, cb: (point: any | null, err?: any) => void) {
    const ll = this.getLatLng(place);
    if (ll) {
      this.findNearestPoint(ll.lat, ll.lng).subscribe({
        next: (resp: any) => cb(resp?.data?.items?.[0] || null),
        error: (err) => {
          // production may not have /nearest yet; fallback to query match
          this.findPointByQuery(fallbackText).subscribe({
            next: (resp2: any) => cb(resp2?.data?.items?.[0] || null),
            error: (err2) => cb(null, err2),
          });
        }
      });
      return;
    }
    this.findPointByQuery(fallbackText).subscribe({
      next: (resp: any) => cb(resp?.data?.items?.[0] || null),
      error: (err) => cb(null, err),
    });
  }

  searchTransfer() {
    this.transferError = '';
    if (!this.transferFromPlace || !this.transferToPlace) {
      this.transferError = this.translate.instant('folder.errors.selectPoints');
      return;
    }
    const pax = Math.min(20, Math.max(1, Number(this.transferPax || 1)));
    this.transferSearching = true;

    const fromLL = this.getLatLng(this.transferFromPlace);
    const toLL = this.getLatLng(this.transferToPlace);
    if (!fromLL || !toLL) {
      this.transferSearching = false;
      this.transferError = this.translate.instant('folder.errors.coordinatesMissing');
      return;
    }

    this.transferSearching = false;
    const date = this.transferDate || this.today();
    const time = this.transferTime || this.nowTime();

    this.router.navigate(['/transfer-results'], {
      queryParams: {
        fromLat: fromLL.lat,
        fromLng: fromLL.lng,
        toLat: toLL.lat,
        toLng: toLL.lng,
        fromName: this.transferFromText,
        toName: this.transferToText,
        pax,
        date,
        time,
      }
    });
  }

  private today() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private nowTime() {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  searchCar() {
    if (!this.carCityText) return;
    const q = this.carCityQueryText || this.carCityText;
    this.router.navigate(['/car-search'], { queryParams: { city: q } });
  }

  private openCarPicker() {
    this.carPickerStage = 'city';
    this.selectedCity = null;
    this.ensureCitiesLoaded();
    this.filterCarPicker('');
  }

  backCarPicker() {
    this.carPickerStage = 'city';
    this.selectedCity = null;
    this.searchQuery = '';
    this.filterCarPicker('');
  }

  selectCarCityCity(city: any) {
    this.selectedCity = city;
    this.carPickerStage = 'town';
    this.searchQuery = '';
    this.filterCarPicker('');
  }

  selectCarCityTown(town: any) {
    const cityName = this.selectedCity?.name || '';
    const townName = town?.name || '';
    this.selectedDistrict = town;
    this.carCityProvinceText = cityName;
    this.carCityText = townName || cityName;
    // Query param for car search: if "Merkez" chosen, filter by province name.
    this.carCityQueryText = (this.carCityText === 'Merkez' ? cityName : this.carCityText);
    this.closeModal();
  }

  selectCarCityCenter() {
    const cityName = this.selectedCity?.name || '';
    this.selectedDistrict = { name: 'Merkez' };
    this.carCityProvinceText = cityName;
    this.carCityText = 'Merkez';
    this.carCityQueryText = cityName;
    this.closeModal();
  }

  private ensureCitiesLoaded() {
    if (this.cities.length || this.citiesLoading) return;
    this.citiesLoading = true;
    this.http.get(`${this.apiBase}/cities`).subscribe({
      next: (resp: any) => {
        this.cities = resp?.data?.items || [];
        this.citiesLoading = false;
        this.setDefaultCitySelection();
        this.rebuildCoveredCities();
        this.filterCarPicker(this.searchQuery || '');
      },
      error: () => {
        this.citiesLoading = false;
      }
    });
  }

  private setDefaultCitySelection() {
    if (!this.cities?.length || this.selectedCity) return;
    const lower = (v: any) => String(v || '').toLowerCase();
    // Şehri Antalya + ilçesi Alanya olarak seçmeye çalış
    const cityAntalya =
      this.cities.find((c: any) => lower(c.slug) === 'antalya') ||
      this.cities.find((c: any) => lower(c.name) === 'antalya');

    let chosenCity: any = cityAntalya || null;
    let chosenDistrict: any = null;

    if (chosenCity) {
      const districts = (chosenCity.districts || chosenCity.towns || []) as any[];
      chosenDistrict = districts.find((d: any) => lower(d.name) === 'alanya') || districts[0] || null;
    }

    // Eğer Antalya bulunamazsa, Alanya isimli bir şehir varsa onu al.
    if (!chosenCity) {
      chosenCity = this.cities.find((c: any) => lower(c.slug) === 'alanya' || lower(c.name) === 'alanya') || this.cities[0];
      const districts = (chosenCity?.districts || chosenCity?.towns || []) as any[];
      chosenDistrict = districts[0] || null;
    }

    if (!chosenCity) return;

    this.selectedCity = chosenCity;
    this.selectedDistrict = chosenDistrict;
    this.carCityProvinceText = chosenCity.name;
    this.carCityText = chosenDistrict?.name || chosenCity.name;
    this.carCityQueryText = this.carCityText === 'Merkez' ? chosenCity.name : this.carCityText;
    this.fetchCityBusinesses();
    this.fetchCityActivities();
  }

  private filterCarPicker(q: string) {
    const term = (q || '').trim().toLocaleLowerCase('tr-TR');
    if (this.carPickerStage === 'city') {
      const list = this.cities || [];
      this.carPickerList = term
        ? list.filter((c: any) => String(c?.name || '').toLocaleLowerCase('tr-TR').includes(term))
        : list.slice(0, 50);
      return;
    }
    const towns = (this.selectedCity?.districts || this.selectedCity?.towns || []) as any[];
    const filtered = term
      ? towns.filter((t: any) => String(t?.name || '').toLocaleLowerCase('tr-TR').includes(term))
      : towns.slice(0, 50);
    const centerItem = { name: 'Merkez', __center: true };
    this.carPickerList = term ? filtered : [centerItem, ...filtered];
  }

  resolveUrl(url?: string) {
    return resolvePublicUrl(url, this.apiBase);
  }

  get selectedLocationLabel(): string {
    const city = this.selectedCity?.name;
    const district = this.selectedDistrict?.name;
    if (city && district) return `${city} / ${district}`;
    if (city) return city;
    return this.translate.instant('folder.changeLocation');
  }

  // --- Location side panel (cities with covers) ---
  private coverUrl(obj: any): string {
    if (!obj) return '';

    const candidates = [
      obj?.coverImage?.url,
      obj?.coverImageUrl,
      obj?.imageUrl,
      obj?.image,
      obj?.cover,
      obj?.coverUrl,
      obj?.coverImage,
    ];

    for (const c of candidates) {
      if (!c) continue;
      if (typeof c === 'string' && c.trim()) return c.trim();
      if (typeof c === 'object' && typeof c.url === 'string' && c.url.trim()) return c.url.trim();
    }

    return '';
  }

  private normalizeCover(obj: any) {
    const url = this.coverUrl(obj);
    if (!url) return;
    if (!obj.coverImage || typeof obj.coverImage !== 'object') obj.coverImage = { url };
    if (!obj.coverImage.url) obj.coverImage.url = url;
  }

  private rebuildCoveredCities() {
    if (!this.cities?.length) return;

    const result: any[] = [];
    for (const city of this.cities) {
      const cityCopy = city;
      this.normalizeCover(cityCopy);
      const cityCover = this.coverUrl(cityCopy);
      if (!cityCover) continue;

      const districts = (cityCopy?.districts || cityCopy?.towns || []) as any[];
      for (const d of districts) this.normalizeCover(d);
      const coveredDistricts = districts.filter((d: any) => !!this.coverUrl(d));

      result.push({
        ...cityCopy,
        districts: coveredDistricts,
      });
    }

    this.coveredCities = result;
    this.coveredDestinations = this.buildCoveredDestinations(result);
    this.coveredLoading = false;
    this.syncCoveredSelected();
  }

  private buildCoveredDestinations(cities: any[]) {
    const list: Array<{ city: any; district?: any; name: string; coverImage?: any }> = [];
    for (const city of cities || []) {
      const districts = (city?.districts || []) as any[];
      if (districts.length) {
        for (const d of districts) {
          list.push({ city, district: d, name: d?.name || city?.name, coverImage: d?.coverImage });
        }
        continue;
      }
      // Fallback: if a city has cover but no covered districts, show the city itself.
      list.push({ city, name: city?.name, coverImage: city?.coverImage });
    }
    return list;
  }

  private ensureCoveredCitiesLoaded() {
    if (this.coveredCities.length || this.coveredLoading) return;
    if (this.cities.length) {
      this.coveredLoading = false;
      this.rebuildCoveredCities();
      return;
    }
    this.coveredLoading = true;
    this.ensureCitiesLoaded();
  }

  openLocationPanel() {
    this.locationPanelOpen = true;
    this.ensureCoveredCitiesLoaded();
    this.syncCoveredSelected();
  }

  closeLocationPanel() {
    this.locationPanelOpen = false;
  }

  private syncCoveredSelected() {
    if (!this.selectedCity) return;
    const match = this.coveredCities.find((c: any) => c.name === this.selectedCity.name);
    this.coveredSelectedCity = match || null;
  }

  pickCoveredCity(city: any) {
    this.coveredSelectedCity = city;
    const districts = (city?.districts || city?.towns || []) as any[];
    if (!districts.length) {
      this.applySelectedLocation(city, null);
      this.closeLocationPanel();
    }
  }

  pickCoveredDistrict(district: any) {
    if (!this.coveredSelectedCity) return;
    this.applySelectedLocation(this.coveredSelectedCity, district);
    this.closeLocationPanel();
  }

  pickDestination(it: any) {
    if (!it?.city) return;
    this.applySelectedLocation(it.city, it.district || null);
  }

  private applySelectedLocation(city: any, district: any) {
    this.selectedCity = city;
    this.selectedDistrict = district || null;
    this.carCityProvinceText = city?.name || '';
    this.carCityText = district?.name || city?.name || '';
    this.carCityQueryText = this.carCityText === 'Merkez' ? city?.name : this.carCityText;

    // Debug: current selection
    // eslint-disable-next-line no-console
    console.log('[location] selected:', {
      city: this.selectedCity?.name,
      town: this.selectedDistrict?.name || null,
    });

    // Persist selection for other pages (e.g. business list)
    try {
      const cityName = String(city?.name || '').trim();
      const townName = String(district?.name || '').trim();
      if (cityName) localStorage.setItem('SELECTED_CITY', cityName);
      if (townName) localStorage.setItem('SELECTED_TOWN', townName);
      if (!townName) localStorage.removeItem('SELECTED_TOWN');
    } catch {
      // ignore storage errors
    }

    // Clear lists so UI reflects the new selection immediately.
    this.nearbyBusinesses = [];
    this.nearbyActivities = [];
    this.fetchCityBusinesses();
    this.fetchCityActivities();
  }

  private fetchCityBusinesses() {
    const cityName = this.selectedCity?.name;
    if (!cityName) return;
    this.nearbyBusinessesLoading = true;
    const params = new URLSearchParams({ city: cityName, limit: '3', lang: this.currentLang() });
    const districtName = String(this.selectedDistrict?.name || '').trim();
    if (districtName && districtName !== 'Merkez') params.set('town', districtName);
    this.http.get(`${this.apiBase}/businesses?${params.toString()}`).subscribe({
      next: (resp: any) => {
        this.nearbyBusinesses = resp?.data?.items || [];
        this.nearbyBusinessesLoading = false;
      },
      error: () => {
        this.nearbyBusinessesLoading = false;
      },
    });
  }

  private fetchCityActivities() {
    const cityName = this.selectedCity?.name;
    if (!cityName) return;
    this.nearbyActivitiesLoading = true;
    const params = new URLSearchParams({ city: cityName, limit: '5', lang: this.currentLang() });
    const districtName = String(this.selectedDistrict?.name || '').trim();
    if (districtName && districtName !== 'Merkez') params.set('town', districtName);
    this.http.get(`${this.apiBase}/activities?${params.toString()}`).subscribe({
      next: (resp: any) => {
        this.nearbyActivities = resp?.data?.items || [];
        this.nearbyActivitiesLoading = false;
      },
      error: () => {
        this.nearbyActivitiesLoading = false;
      },
    });
  }

  private currentLang() {
    return detectAppLang();
  }
}

