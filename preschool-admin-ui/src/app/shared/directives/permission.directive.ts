import { Directive, Input, TemplateRef, ViewContainerRef, effect, inject } from '@angular/core';
import { PermissionService } from '../../core/services/permission.service';

/** Structural directive: `*appHasPermission="['SuperAdmin','PreschoolAdmin']"` shows content only for allowed roles. */
@Directive({
  selector: '[appHasPermission]',
  standalone: true,
})
export class PermissionDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly permissionService = inject(PermissionService);

  private roles: string[] = [];
  private rendered = false;

  @Input({ required: true })
  set appHasPermission(roles: string[]) {
    this.roles = roles ?? [];
    this.updateView();
  }

  private updateView(): void {
    const allowed = this.permissionService.hasAnyRole(this.roles);
    if (allowed && !this.rendered) {
      this.viewContainer.createEmbeddedView(this.templateRef);
      this.rendered = true;
    } else if (!allowed && this.rendered) {
      this.viewContainer.clear();
      this.rendered = false;
    }
  }
}
