import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api';
import { AuthService } from '../core/auth.service';
import { Family } from './family';

describe('family messages', () => {
  it('loads the parent data and sends a note for the selected child', async () => {
    const child = { id: 'child-1', name: 'Asha', regId: 'KS1', programName: 'Nursery', dateOfBirth: null };
    const note = { id: 'note-1', childName: 'Asha', text: 'Hello school', sentAt: '2026-01-01T10:00:00Z', reply: null };
    const get = vi.fn((path: string) => Promise.resolve(path === '/family/children' ? [child] : []));
    const post = vi.fn(() => Promise.resolve(note));
    await TestBed.configureTestingModule({
      imports: [Family],
      providers: [
        { provide: ApiService, useValue: { get, post } },
        { provide: AuthService, useValue: { user: signal({ name: 'Parent', schoolName: 'School', schools: [] }) } },
        { provide: Router, useValue: {} },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(Family);
    await fixture.whenStable();
    fixture.detectChanges();

    const messages = Array.from(fixture.nativeElement.querySelectorAll('nav button') as NodeListOf<HTMLButtonElement>)
      .find((button) => button.textContent?.trim() === 'Messages');
    messages?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Hello school';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(post).toHaveBeenCalledWith('/family/notes', { childId: 'child-1', text: 'Hello school' });
    expect(fixture.nativeElement.textContent).toContain('Hello school');
  });
});
