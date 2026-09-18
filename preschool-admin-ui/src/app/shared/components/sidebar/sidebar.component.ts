import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { PermissionDirective } from '../../directives/permission.directive';
import { RoleName } from '../../../core/enums/role-name.enum';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles?: RoleName[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatListModule, MatIconModule, PermissionDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly collapsed = input(false);

  protected readonly navItems: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    { label: 'Schools', icon: 'school', route: '/schools', roles: [RoleName.SuperAdmin, RoleName.PreschoolAdmin] },
    { label: 'Branches', icon: 'apartment', route: '/schools/branches', roles: [RoleName.SuperAdmin, RoleName.PreschoolAdmin] },
    { label: 'Teachers', icon: 'person', route: '/teachers', roles: [RoleName.SuperAdmin, RoleName.PreschoolAdmin] },
    { label: 'Classrooms', icon: 'meeting_room', route: '/classrooms' },
    { label: 'Parents', icon: 'family_restroom', route: '/parents', roles: [RoleName.SuperAdmin, RoleName.PreschoolAdmin] },
    { label: 'Students', icon: 'groups', route: '/students' },
    { label: 'Attendance', icon: 'fact_check', route: '/attendance' },
    { label: 'Check-In/Out', icon: 'login', route: '/checkinout' },
    { label: 'Fee Structures', icon: 'payments', route: '/fee-structures', roles: [RoleName.SuperAdmin, RoleName.PreschoolAdmin] },
    { label: 'Payments', icon: 'receipt_long', route: '/payments', roles: [RoleName.SuperAdmin, RoleName.PreschoolAdmin] },
    { label: 'Settings', icon: 'settings', route: '/settings' },
  ];
}
