import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';

export interface VideoDto {
  id: number;
  title: string;
  description?: string | null;
  url: string;
  thumbnail_url?: string | null;
  duration?: number | null;
  unit_id: number;
  order_index: number;
}

export interface VideoPayload {
  title: string;
  description: string;
  unit_id: number;
  order_index: number;
  video?: File | null;
  thumbnail?: File | null;
}

export interface VideosResponse {
  data: VideoDto[];
  meta?: { total: number; page: number; limit: number };
}

@Injectable({ providedIn: 'root' })
export class VideoService extends BaseApiService {
  protected override readonly serviceName = 'base' as const;

  getMyVideosByUnit(
    unitId: number,
    params?: { page?: number; limit?: number },
  ): Observable<VideosResponse> {
    const query: Record<string, string> = {};
    if (params?.page) query['page'] = String(params.page);
    if (params?.limit) query['limit'] = String(params.limit);
    return this.get<VideosResponse>(`me/units/${unitId}/videos`, query);
  }

  getVideosByUnit(
    unitId: number,
    params?: { page?: number; limit?: number; title?: string },
  ): Observable<VideosResponse> {
    const query: Record<string, string> = { unit_id: String(unitId) };
    if (params?.page) query['page'] = String(params.page);
    if (params?.limit) query['limit'] = String(params.limit);
    if (params?.title) query['title'] = params.title;
    return this.get<VideosResponse>('videos', query);
  }

  getMyVideoPlaybackUrl(unitId: number, videoId: number): Observable<{ data: { url: string } }> {
    return this.get<{ data: { url: string } }>(`me/units/${unitId}/videos/${videoId}/play`);
  }

  createVideo(payload: VideoPayload): Observable<{ data: VideoDto }> {
    return this.post('videos', this.toFormData(payload));
  }

  updateVideo(id: number, payload: VideoPayload): Observable<{ data: VideoDto }> {
    return this.patch(`videos/${id}`, this.toFormData(payload));
  }

  deleteVideo(id: number): Observable<unknown> {
    return this.delete(`videos/${id}`);
  }

  private toFormData(payload: VideoPayload): FormData {
    const data = new FormData();
    data.append('title', payload.title.trim());
    data.append('description', payload.description.trim());
    data.append('unit_id', String(payload.unit_id));
    data.append('order_index', String(payload.order_index));
    if (payload.video) data.append('video', payload.video);
    if (payload.thumbnail) data.append('thumbnail', payload.thumbnail);
    return data;
  }
}
