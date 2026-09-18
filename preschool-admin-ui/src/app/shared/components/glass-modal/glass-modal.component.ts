import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

export interface GlassModalData {
  title: string;
  message: string;
}

/**
 * Glass-styled dialog shell. Open via `MatDialog.open(GlassModalComponent, { data, panelClass: 'glass-dialog-panel' })`;
 * the `glass-dialog-panel` class (see global.scss) makes MatDialog's backdrop blur instead of dim-only.
 */
@Component({
  selector: 'app-glass-modal',
  standalone: true,
  imports: [MatDialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="glass-modal anim-fade-in">
      <h2 mat-dialog-title>{{ data.title }}</h2>
      <mat-dialog-content>{{ data.message }}</mat-dialog-content>
      <mat-dialog-actions align="end">
        <button class="glass-btn" type="button" (click)="dialogRef.close()">Close</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [
    `
      .glass-modal {
        min-width: 280px;
      }
    `,
  ],
})
export class GlassModalComponent {
  readonly dialogRef = inject(MatDialogRef<GlassModalComponent>);
  readonly data: GlassModalData = inject(MAT_DIALOG_DATA);
}
