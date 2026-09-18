import { TestBed } from '@angular/core/testing';
import { fakeAsync, tick } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  it('pushes and auto-dismisses a notification', fakeAsync(() => {
    service.success('Saved successfully', 100);
    expect(service.notifications().length).toBe(1);

    tick(150);
    expect(service.notifications().length).toBe(0);
  }));

  it('dismisses a notification manually', () => {
    service.error('Something failed', 0);
    const [notification] = service.notifications();

    service.dismiss(notification.id);

    expect(service.notifications().length).toBe(0);
  });
});
