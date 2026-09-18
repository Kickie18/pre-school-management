import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { ThemeService } from '../../core/services/theme.service';
import { AuthFacade } from '../../state/facades/auth.facade';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [MatCardModule, MatSlideToggleModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly authFacade = inject(AuthFacade);

  onThemeToggle(checked: boolean): void {
    this.theme.setMode(checked ? 'dark' : 'light');
  }
}
