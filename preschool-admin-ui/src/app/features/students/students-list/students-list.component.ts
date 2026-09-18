import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { StudentsFacade } from '../../../state/facades/students.facade';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { PermissionDirective } from '../../../shared/directives/permission.directive';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { Student } from '../../../core/models/student.model';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { RoleName } from '../../../core/enums/role-name.enum';
import { StudentStatusLabels } from '../../../core/enums/student-status.enum';

@Component({
  selector: 'app-students-list',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    DataTableComponent,
    SearchBoxComponent,
    PaginationComponent,
    PermissionDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './students-list.component.html',
  styleUrl: './students-list.component.scss',
})
export class StudentsListComponent implements OnInit {
  protected readonly facade = inject(StudentsFacade);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly roleName = RoleName;
  protected readonly statusLabels = StudentStatusLabels;

  protected readonly columns: TableColumn<Student>[] = [
    { key: 'admissionNumber', label: 'Admission #', sortable: true },
    { key: 'firstName', label: 'First Name', sortable: true },
    { key: 'lastName', label: 'Last Name', sortable: true },
    { key: 'bloodGroup', label: 'Blood Group' },
    { key: 'joiningDate', label: 'Joining Date', type: 'date' },
  ];

  protected readonly actions: TableAction<Student>[] = [
    { icon: 'edit', label: 'Edit', handler: (row) => this.edit(row) },
    { icon: 'delete', label: 'Delete', color: 'warn', handler: (row) => this.remove(row) },
  ];

  ngOnInit(): void {
    this.facade.load();
  }

  onSearch(search: string): void {
    this.facade.load({ search, pageNumber: 1 });
  }

  onPageChange(event: { pageNumber: number; pageSize: number }): void {
    this.facade.load(event);
  }

  create(): void {
    this.router.navigate(['/students/new']);
  }

  edit(student: Student): void {
    this.router.navigate(['/students', student.id, 'edit']);
  }

  async remove(student: Student): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Student',
      message: `Are you sure you want to remove ${student.firstName} ${student.lastName}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (confirmed) this.facade.remove(student.id);
  }
}
