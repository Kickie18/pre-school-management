import { ErrorHandler, Injectable, inject } from '@angular/core';
import { LoggingService } from './logging.service';

/** Catches uncaught synchronous/async errors anywhere in the app (outside HTTP, handled separately). */
@Injectable()
export class GlobalErrorHandlerService implements ErrorHandler {
  private readonly logger = inject(LoggingService);

  handleError(error: unknown): void {
    this.logger.error('Unhandled application error', error);
  }
}
