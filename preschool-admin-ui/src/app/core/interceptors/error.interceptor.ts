import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';
import { LoggingService } from '../services/logging.service';
import { ApiResponse } from '../models/api-response.model';

/** Maps API/network errors to user-facing notifications and logs them centrally. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notifications = inject(NotificationService);
  const logger = inject(LoggingService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const message = extractErrorMessage(error);
        if (error.status === 0) {
          notifications.error('Unable to reach the server. Check your connection.');
        } else if (error.status === 401) {
          // Handled by auth interceptor; avoid duplicate noisy toast.
        } else if (error.status === 403) {
          notifications.error('You do not have permission to perform this action.');
        } else if (error.status >= 500) {
          notifications.error('A server error occurred. Please try again later.');
        } else {
          notifications.error(message);
        }
        logger.error(`HTTP ${error.status} on ${req.method} ${req.url}`, error);
      }
      return throwError(() => error);
    }),
  );
};

function extractErrorMessage(error: HttpErrorResponse): string {
  const body = error.error as ApiResponse<unknown> | undefined;
  if (body?.errors?.length) return body.errors.join(', ');
  if (body?.message) return body.message;
  return error.message || 'An unexpected error occurred.';
}
