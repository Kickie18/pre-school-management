import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface AppNotification {
  id: number;
  type: NotificationType;
  message: string;
  durationMs: number;
}

let nextId = 1;

/** Signal-backed toast/notification queue consumed by the NotificationComponent. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notificationsSignal = signal<AppNotification[]>([]);
  readonly notifications = this.notificationsSignal.asReadonly();

  success(message: string, durationMs = 4000): void {
    this.push('success', message, durationMs);
  }

  error(message: string, durationMs = 6000): void {
    this.push('error', message, durationMs);
  }

  info(message: string, durationMs = 4000): void {
    this.push('info', message, durationMs);
  }

  warning(message: string, durationMs = 5000): void {
    this.push('warning', message, durationMs);
  }

  dismiss(id: number): void {
    this.notificationsSignal.update((list) => list.filter((n) => n.id !== id));
  }

  private push(type: NotificationType, message: string, durationMs: number): void {
    const notification: AppNotification = { id: nextId++, type, message, durationMs };
    this.notificationsSignal.update((list) => [...list, notification]);
    if (durationMs > 0) {
      setTimeout(() => this.dismiss(notification.id), durationMs);
    }
  }
}
