import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { PagedQuery, PagedResult } from '../models/paged-result.model';

/**
 * Generic CRUD service for any resource exposed via the standard
 * `GET/POST/PUT/DELETE /api/{resource}` convention used by BaseCrudController.
 */
@Injectable({ providedIn: 'root' })
export abstract class CrudService<TEntity, TCreate = Partial<TEntity>, TUpdate = TCreate> extends BaseApiService {
  protected abstract readonly resourcePath: string;

  getAll(query?: PagedQuery): Observable<PagedResult<TEntity>> {
    return this.getPaged<TEntity>(this.resourcePath, query);
  }

  getById(id: string): Observable<TEntity> {
    return this.get<TEntity>(`${this.resourcePath}/${id}`);
  }

  create(payload: TCreate): Observable<TEntity> {
    return this.post<TEntity, TCreate>(this.resourcePath, payload);
  }

  update(id: string, payload: TUpdate): Observable<TEntity> {
    return this.put<TEntity, TUpdate>(`${this.resourcePath}/${id}`, payload);
  }

  remove(id: string): Observable<{ id: string }> {
    return this.delete<{ id: string }>(`${this.resourcePath}/${id}`);
  }
}
