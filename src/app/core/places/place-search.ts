export type PlacePrediction = {
  description: string;
  place_id: string;
  types?: string[];
};

type SearchOptions = {
  lang?: string;
  country?: string;
};

export class TrPlaceSearch {
  private autocompleteService: any = null;
  private sessionToken: any = null;

  async search(input: string, options?: SearchOptions): Promise<PlacePrediction[]> {
    const q = String(input || '').trim();
    if (q.length < 2) return [];

    const ok = await this.ensureReady();
    if (!ok) return [];

    const g = (window as any)?.google;
    const lang = String(options?.lang || 'tr').trim() || 'tr';
    const country = String(options?.country || 'tr').trim() || 'tr';

    const baseReq: any = {
      input: q,
      sessionToken: this.sessionToken,
      componentRestrictions: { country },
      language: lang,
    };

    const [geoPreds, estPreds] = await Promise.all([
      this.getPredictions({ ...baseReq, types: ['geocode'] }),
      this.getPredictions({ ...baseReq, types: ['establishment'] }),
    ]);

    const streetPreds = geoPreds.filter((p) => this.isStreetPrediction(p));
    const hotelPreds = estPreds.filter((p) => this.isHotelPrediction(p));
    const combined = [...streetPreds, ...geoPreds, ...hotelPreds, ...estPreds];
    return this.uniquePredictions(combined).slice(0, 8);
  }

  private async ensureReady(): Promise<boolean> {
    for (let i = 0; i < 10; i += 1) {
      const g = (window as any)?.google;
      if (g?.maps?.places) {
        if (!this.autocompleteService) this.autocompleteService = new g.maps.places.AutocompleteService();
        if (!this.sessionToken) this.sessionToken = new g.maps.places.AutocompleteSessionToken();
        return true;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    return false;
  }

  private getPredictions(request: any): Promise<PlacePrediction[]> {
    if (!this.autocompleteService) return Promise.resolve([]);
    const g = (window as any)?.google;

    return new Promise((resolve) => {
      this.autocompleteService.getPlacePredictions(request, (preds: any[], status: string) => {
        if (status !== g?.maps?.places?.PlacesServiceStatus?.OK || !Array.isArray(preds)) {
          resolve([]);
          return;
        }
        const mapped = preds.map((p: any) => ({
          description: String(p?.description || '').trim(),
          place_id: String(p?.place_id || '').trim(),
          types: Array.isArray(p?.types) ? p.types : [],
        })).filter((p: PlacePrediction) => !!p.description && !!p.place_id);
        resolve(mapped);
      });
    });
  }

  private isHotelPrediction(p: any): boolean {
    const text = String(p?.description || '').toLowerCase();
    return text.includes('hotel') || text.includes('otel');
  }

  private isStreetPrediction(p: any): boolean {
    const types = Array.isArray(p?.types) ? p.types : [];
    if (types.includes('route') || types.includes('street_address')) return true;
    const text = String(p?.description || '').toLowerCase();
    return text.includes(' cad') || text.includes(' cadd') || text.includes(' sok') || text.includes(' mah');
  }

  private uniquePredictions(items: PlacePrediction[]) {
    const seen = new Set<string>();
    const out: PlacePrediction[] = [];
    for (const p of items) {
      if (!p?.place_id || seen.has(p.place_id)) continue;
      seen.add(p.place_id);
      out.push(p);
    }
    return out;
  }
}

