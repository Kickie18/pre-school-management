import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, inject, input, model, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Icon } from './icon';
import { DataService } from '../core/data.service';

@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display:inline-flex' },
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 48 48" aria-label="Kridaverse Logo">
      <path d="M24 40V22" fill="none" stroke="#34c3a7" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M23 25C23 16.5 17 11 8 11c0 9 6 14.5 15 14z" fill="#34c3a7"/>
      <path d="M25 21.5C25 13.5 30.5 8 39.5 8c0 8.5-5.5 14-14.5 13.5z" fill="#8fe3d2"/>
      <circle cx="24" cy="40" r="4" fill="#f2b632"/>
    </svg>`,
})
export class Logo { readonly size = input(36); }

@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="backdrop" (click)="closed.emit()">
      <div class="modal" [class.wide]="wide()" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <div class="modal-head">
          <h3>{{ title() }}</h3>
          <button class="icon-btn" (click)="closed.emit()" aria-label="Close"><app-icon name="close" /></button>
        </div>
        <div class="modal-body"><ng-content /></div>
        <div class="modal-foot"><ng-content select="[footer]" /></div>
      </div>
    </div>`,
})
export class Modal {
  readonly title = input('');
  readonly wide = input(false, { transform: booleanAttribute });
  readonly closed = output<void>();
}

export interface TabOption { id: string; label: string; count?: number; }

@Component({
  selector: 'app-program-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  styles: `
    :host { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .track { display: flex; gap: 10px; overflow-x: auto; scroll-behavior: smooth; scrollbar-width: none; padding: 2px; flex: 1; }
    .track::-webkit-scrollbar { display: none; }
    .nav { width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); display: grid; place-items: center; flex: none; color: var(--muted); box-shadow: var(--shadow-xs); transition: border-color var(--dur-fast), color var(--dur-fast); }
    .nav:hover { border-color: var(--border-strong); color: var(--text); }
    .nav app-icon { width: 16px; height: 16px; }
    .chip .count { font-family: var(--font-mono); background: var(--surface-3); color: var(--muted); border-radius: 5px; padding: 0 6px; font-size: 11px; line-height: 18px; }
    :host(.vertical) { display: block; }
    .dotc { width: 6px; height: 6px; border-radius: 50%; background: var(--border-strong); flex: none; }
    .rail-item.active .dotc { background: var(--primary); }
    .chip.active .count { background: color-mix(in srgb, var(--surface) 22%, transparent); color: inherit; }
  `,
  host: { '[class.vertical]': 'vertical()' },
  template: `
    @if (vertical()) {
      <div class="rail-panel">
        <div class="rail-title">Programs</div>
        <div class="rail-list" role="tablist" aria-orientation="vertical">
          @for (o of options(); track o.id) {
            <button class="rail-item" role="tab" [attr.aria-selected]="value() === o.id" [class.active]="value() === o.id" (click)="value.set(o.id)">
              <span class="dotc"></span>{{ o.label }} @if (o.count !== undefined) { <span class="count">{{ o.count }}</span> }
            </button>
          }
        </div>
      </div>
    } @else {
      <button class="nav" (click)="scroll(-1)" aria-label="Scroll left"><app-icon name="chevronLeft" /></button>
      <div class="track" #track>
        @for (o of options(); track o.id) {
          <button class="chip" [class.active]="value() === o.id" (click)="value.set(o.id)">
            {{ o.label }} @if (o.count !== undefined) { <span class="count">{{ o.count }}</span> }
          </button>
        }
      </div>
      <button class="nav" (click)="scroll(1)" aria-label="Scroll right"><app-icon name="chevronRight" /></button>
    }
  `,
})
export class ProgramTabs {
  private readonly data = inject(DataService);
  readonly value = model<string>('');
  readonly includeAll = input(false, { transform: booleanAttribute });
  readonly includeUntagged = input(false, { transform: booleanAttribute });
  readonly counts = input<Record<string, number> | null>(null);
  readonly custom = input<TabOption[] | null>(null);
  /** Render as a vertical rail list instead of a horizontal chip strip. */
  readonly vertical = input(false, { transform: booleanAttribute });
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  readonly options = computed<TabOption[]>(() => {
    if (this.custom()) return this.custom()!;
    const c = this.counts();
    const opts: TabOption[] = this.data.programs().map((p) => ({ id: p.id, label: p.name, count: c?.[p.id] }));
    if (this.includeUntagged()) opts.push({ id: 'untagged', label: 'untagged', count: c?.['untagged'] });
    if (this.includeAll()) opts.unshift({ id: 'all', label: 'All Programs', count: c?.['all'] });
    return opts;
  });

  scroll(dir: number) { this.track()?.nativeElement.scrollBy({ left: dir * 240 }); }
}

@Component({
  selector: 'app-child-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Modal, ProgramTabs, FormsModule],
  styles: `
    .head { display: flex; align-items: center; justify-content: space-between; }
    .sel { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .pill { display: inline-flex; align-items: center; gap: 6px; background: var(--surface-2); border: 1px solid var(--border); color: var(--text); border-radius: 999px; padding: 3px 6px 3px 3px; font-weight: 540; font-size: 13px; }
    .pill button { border: 0; background: transparent; color: var(--muted); display: grid; place-items: center; padding: 0; border-radius: 50%; }
    .pill button:hover { color: var(--red); }
    .pill app-icon { width: 14px; height: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px; }
    .kid { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); text-align: left; font-weight: 520; color: var(--text-2); transition: border-color var(--dur-fast), background-color var(--dur-fast), box-shadow var(--dur-fast); }
    .kid:hover { border-color: var(--border-strong); }
    .kid.on { border-color: var(--primary); background: var(--primary-50); color: var(--text); box-shadow: 0 0 0 1px var(--primary) inset; }
  `,
  template: `
    <div class="card">
      <div class="head">
        <h3 class="section-title"><app-icon [name]="staffMode() ? 'users' : 'baby'" /> {{ staffMode() ? 'Staff' : 'Children' }} <span class="req">*</span></h3>
        <button class="btn btn-outline-primary btn-sm" (click)="open = true">Select</button>
      </div>
      @if (selected().length === 0) {
        <p class="muted" style="margin-top:8px">No {{ staffMode() ? 'staff' : 'children' }} selected.</p>
      } @else {
        <div class="sel">
          @for (id of selected().slice(0, 12); track id) {
            <span class="pill"><span class="avatar avatar-sm">{{ nameOf(id)[0] }}</span>{{ nameOf(id) }}
              <button (click)="toggle(id)" aria-label="Remove"><app-icon name="close" /></button></span>
          }
          @if (selected().length > 12) { <span class="pill">+{{ selected().length - 12 }} more</span> }
        </div>
      }
    </div>
    @if (open) {
      <app-modal [title]="staffMode() ? 'Select Staff' : 'Select Children'" wide (closed)="open = false">
        @if (!staffMode()) { <app-program-tabs [(value)]="program" /> }
        <div class="row between">
          <div class="search grow"><app-icon name="search" /><input class="input" placeholder="Search by name" [(ngModel)]="q" /></div>
          <button class="btn btn-outline" (click)="selectAll()">{{ allSelected() ? 'Unselect all' : 'Select all' }}</button>
        </div>
        <div class="grid">
          @for (p of people(); track p.id) {
            <button class="kid" [class.on]="selected().includes(p.id)" (click)="toggle(p.id)">
              <span class="avatar avatar-sm">{{ p.name[0] }}</span>{{ p.name }}
            </button>
          } @empty { <p class="muted">No one found.</p> }
        </div>
        <ng-container footer>
          <span class="muted grow">{{ selected().length }} selected</span>
          <button class="btn btn-primary" (click)="open = false">Done</button>
        </ng-container>
      </app-modal>
    }
  `,
})
export class ChildPicker {
  private readonly data = inject(DataService);
  readonly selected = model<string[]>([]);
  readonly staffMode = input(false, { transform: booleanAttribute });
  open = false;
  q = '';
  program = this.data.programs()[0]?.id ?? '';

  people() {
    const q = this.q.toLowerCase();
    const list = this.staffMode() ? this.data.staff() : this.data.childrenIn(this.program);
    return list.filter((p) => p.name.toLowerCase().includes(q));
  }
  nameOf(id: string) {
    return (this.staffMode() ? this.data.staff().find((s) => s.id === id)?.name : this.data.childName(id)) ?? '?';
  }
  allSelected() { const p = this.people(); return p.length > 0 && p.every((x) => this.selected().includes(x.id)); }
  toggle(id: string) { this.selected.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); }
  selectAll() {
    const ids = this.people().map((p) => p.id);
    if (this.allSelected()) this.selected.update((s) => s.filter((x) => !ids.includes(x)));
    else this.selected.update((s) => [...new Set([...s, ...ids])]);
  }
}

@Component({
  selector: 'app-empty',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `<div class="empty"><div class="empty-ico"><app-icon [name]="icon()" /></div><h2>{{ title() }}</h2><p>{{ text() }}</p><ng-content /></div>`,
})
export class Empty {
  readonly icon = input('folder');
  readonly title = input('Nothing here yet');
  readonly text = input('');
}

@Component({
  selector: 'app-access-denied',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="card"><div class="empty" style="padding:80px 16px">
      <div class="empty-ico" style="background:var(--red-50);color:var(--red)"><app-icon name="lock" /></div>
      <h2>Access Denied</h2>
      <p>You don't have permission to access this feature. Please contact your administrator if you believe this is an error.</p>
      <button class="btn btn-primary" style="margin-top:12px" (click)="router.navigateByUrl('/home')">Back to Home</button>
    </div></div>`,
})
export class AccessDenied { protected readonly router = inject(Router); }
