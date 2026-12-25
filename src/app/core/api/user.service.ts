import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';

// ─── Response Models ──────────────────────────────────────
export interface UserDto {
  id: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  deletedBy: string | null;
  email: string;
  userName: string;
  isEmailConfirmed: boolean;
  role: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface AssignedUnit {
  unit_id: number;
  status: string;
  unit: { id: number; name: string };
}

export interface UsersResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: UserDto[];
  errors: unknown | null;
  meta: PaginationMeta;
  path: string;
}

export interface GetUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  [key: string]: string | number | undefined;
}

// ─── Service ─────────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class UserService extends BaseApiService {
  protected override readonly serviceName = 'user' as const;

  getUsers(params: GetUsersParams = {}): Observable<UsersResponse> {
    const queryParams: Record<string, string> = {};
    if (params.page != null) queryParams['page'] = String(params.page);
    if (params.limit != null) queryParams['limit'] = String(params.limit);
    if (params.search) queryParams['search'] = params.search;

    return this.get<UsersResponse>('users', queryParams);
  }

  getAssignedUnits(userId: number): Observable<{ data: AssignedUnit[] }> {
    return this.get<{ data: AssignedUnit[] }>(`users/${userId}/units`);
  }

  assignUnit(userId: number, unitId: number): Observable<unknown> {
    return this.post(`users/${userId}/units/${unitId}`, {});
  }

  revokeUnit(userId: number, unitId: number): Observable<unknown> {
    return this.delete(`users/${userId}/units/${unitId}`);
  }
}
