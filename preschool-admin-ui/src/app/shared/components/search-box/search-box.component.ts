import { ChangeDetectionStrategy, Component, OnDestroy, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { Subject, debounceTime, takeUntil } from 'rxjs';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

@Component({
  selector: 'app-search-box',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" class="search-field">
      <mat-icon matPrefix>search</mat-icon>
      <input matInput [formControl]="control" [placeholder]="placeholder" aria-label="Search" />
      @if (control.value) {
        <button matSuffix mat-icon-button type="button" aria-label="Clear search" (click)="clear()">
          <mat-icon>close</mat-icon>
        </button>
      }
    </mat-form-field>
  `,
  styles: [
    `
      .search-field { width: 100%; max-width: 320px; }
    `,
  ],
})
export class SearchBoxComponent implements OnDestroy {
  readonly placeholder = 'Search...';
  readonly searchChange = output<string>();

  protected readonly control = new FormControl('', { nonNullable: true });
  private readonly destroy$ = new Subject<void>();

  constructor() {
    this.control.valueChanges
      .pipe(debounceTime(APP_CONSTANTS.debounceTimeMs), takeUntil(this.destroy$))
      .subscribe((value) => this.searchChange.emit(value.trim()));
  }

  clear(): void {
    this.control.setValue('');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
