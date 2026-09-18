import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DashboardFacade } from '../../state/facades/dashboard.facade';
import { StudentsApiService } from '../students/students-api.service';

interface SummaryCard {
  label: string;
  value: () => number;
  icon: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatProgressSpinnerModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  protected readonly facade = inject(DashboardFacade);
  private readonly studentsApi = inject(StudentsApiService);

  private readonly studentNames = signal<Map<string, string>>(new Map());

  protected readonly cards: SummaryCard[] = [
    { label: 'Schools', icon: 'school', value: () => this.facade.summary()?.totalSchools ?? 0 },
    { label: 'Branches', icon: 'apartment', value: () => this.facade.summary()?.totalBranches ?? 0 },
    { label: 'Teachers', icon: 'person', value: () => this.facade.summary()?.totalTeachers ?? 0 },
    { label: 'Classrooms', icon: 'meeting_room', value: () => this.facade.summary()?.totalClasses ?? 0 },
    { label: 'Parents', icon: 'family_restroom', value: () => this.facade.summary()?.totalParents ?? 0 },
    { label: 'Students', icon: 'groups', value: () => this.facade.summary()?.totalStudents ?? 0 },
  ];

  protected readonly attendanceCards = computed(() =>
    this.facade.attendanceReport().map((item) => ({ status: item.status, count: item.count })),
  );

  protected readonly checkInOutRows = computed(() =>
    this.facade.checkInOutReport().map((item) => ({
      ...item,
      studentName: this.studentNames().get(item.studentId) ?? item.studentId,
    })),
  );

  ngOnInit(): void {
    this.facade.loadSummary();
    this.facade.loadAttendanceReport();
    this.facade.loadTodayCheckInOutReport();
    this.studentsApi.getAll({ pageSize: 100 }).subscribe((result) => {
      this.studentNames.set(new Map(result.items.map((s) => [s.id, `${s.firstName} ${s.lastName}`])));
    });
  }
}
