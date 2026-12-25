import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';

export interface UnitDto {
  id: number;
  name: string;
  description?: string;
  thumbnail_url?: string;
  order_index: number;
}

export interface UnitPayload {
  name: string;
  description: string;
  order_index: number;
  thumbnail?: File | null;
}

export interface UnitsResponse {
  data: UnitDto[];
  meta?: { total: number; page: number; limit: number };
}

@Injectable({ providedIn: 'root' })
export class UnitService extends BaseApiService {
  protected override readonly serviceName = 'base' as const;

  getMyUnits(params?: { page?: number; limit?: number }): Observable<UnitsResponse> {
    const query: Record<string, string> = {};
    if (params?.page) query['page'] = String(params.page);
    if (params?.limit) query['limit'] = String(params.limit);
    return this.get<UnitsResponse>('me/units', query);
  }

  getUnits(params?: { page?: number; limit?: number }): Observable<UnitsResponse> {
    const query: Record<string, string> = {};
    if (params?.page) query['page'] = String(params.page);
    if (params?.limit) query['limit'] = String(params.limit);
    return this.get<UnitsResponse>('units', query);
  }

  createUnit(payload: UnitPayload): Observable<{ data: UnitDto }> {
    return this.post('units', this.toFormData(payload));
  }

  updateUnit(id: number, payload: UnitPayload): Observable<{ data: UnitDto }> {
    return this.patch(`units/${id}`, this.toFormData(payload));
  }

  deleteUnit(id: number): Observable<unknown> {
    return this.delete(`units/${id}`);
  }

  private toFormData(payload: UnitPayload): FormData {
    const data = new FormData();
    data.append('name', payload.name.trim());
    data.append('description', payload.description.trim());
    data.append('order_index', String(payload.order_index));
    if (payload.thumbnail) data.append('thumbnail', payload.thumbnail);
    return data;
  }
}
