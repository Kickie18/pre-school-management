import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PaymentsApiService } from '../payments-api.service';
import { StudentsApiService } from '../../students/students-api.service';
import { FeeStructuresApiService } from '../../fee-structures/fee-structures-api.service';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Payment } from '../../../core/models/payment.model';
import { PaymentStatusLabels } from '../../../core/enums/payment-status.enum';
import { PaymentMethodLabels } from '../../../core/enums/payment-method.enum';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

interface PaymentRow extends Payment {
  studentName: string;
  feeTypeLabel: string;
  amountDisplay: string;
  paymentDateDisplay: string;
  statusLabel: string;
  methodLabel: string;
}

@Component({
  selector: 'app-payments-list',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTableComponent, SearchBoxComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './payments-list.component.html',
  styleUrl: './payments-list.component.scss',
})
export class PaymentsListComponent implements OnInit {
  private readonly api = inject(PaymentsApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly feeStructuresApi = inject(FeeStructuresApiService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  private readonly studentNames = signal<Map<string, string>>(new Map());
  private readonly feeTypes = signal<Map<string, string>>(new Map());
  private readonly rawItems = signal<Payment[]>([]);
  protected readonly items = computed<PaymentRow[]>(() =>
    this.rawItems().map((p) => ({
      ...p,
      studentName: this.studentNames().get(p.studentId) ?? p.studentId,
      feeTypeLabel: this.feeTypes().get(p.feeStructureId) ?? p.feeStructureId,
      amountDisplay: new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(p.amountPaid),
      paymentDateDisplay: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(p.paymentDate)),
      statusLabel: PaymentStatusLabels[p.status],
      methodLabel: PaymentMethodLabels[p.paymentMethod],
    })),
  );

  protected readonly totalCount = signal(0);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal<number>(APP_CONSTANTS.defaultPageSize);
  protected readonly loading = signal(false);
  private search = '';

  protected readonly columns: TableColumn<PaymentRow>[] = [
    { key: 'studentName', label: 'Student' },
    { key: 'feeTypeLabel', label: 'Fee Type' },
    { key: 'amountDisplay', label: 'Amount Paid' },
    { key: 'paymentDateDisplay', label: 'Payment Date', sortable: true },
    { key: 'methodLabel', label: 'Method' },
    { key: 'transactionReference', label: 'Reference' },
    { key: 'statusLabel', label: 'Status' },
  ];

  protected readonly actions: TableAction<PaymentRow>[] = [
    { icon: 'edit', label: 'Edit', handler: (row) => this.edit(row) },
    { icon: 'delete', label: 'Delete', color: 'warn', handler: (row) => this.remove(row) },
  ];

  ngOnInit(): void {
    this.studentsApi.getAll({ pageSize: 100 }).subscribe((result) => {
      this.studentNames.set(new Map(result.items.map((s) => [s.id, `${s.firstName} ${s.lastName}`])));
    });
    this.feeStructuresApi.getAll({ pageSize: 100 }).subscribe((result) => {
      this.feeTypes.set(new Map(result.items.map((f) => [f.id, f.feeType])));
    });
    this.load();
  }

  load(pageNumber = 1, pageSize = this.pageSize()): void {
    this.loading.set(true);
    this.api.getAll({ pageNumber, pageSize, search: this.search }).subscribe((result) => {
      this.rawItems.set(result.items);
      this.totalCount.set(result.totalCount);
      this.pageNumber.set(result.pageNumber);
      this.pageSize.set(result.pageSize);
      this.loading.set(false);
    });
  }

  onSearch(value: string): void {
    this.search = value;
    this.load(1);
  }

  onPageChange(event: { pageNumber: number; pageSize: number }): void {
    this.load(event.pageNumber, event.pageSize);
  }

  create(): void {
    this.router.navigate(['/payments/new']);
  }

  edit(row: PaymentRow): void {
    this.router.navigate(['/payments', row.id, 'edit']);
  }

  async remove(row: PaymentRow): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Payment',
      message: `Remove the payment of ${row.amountDisplay} from ${row.studentName}?`,
      destructive: true,
    });
    if (!confirmed) return;
    this.api.remove(row.id).subscribe(() => {
      this.notifications.success('Payment removed.');
      this.load(this.pageNumber());
    });
  }
}
