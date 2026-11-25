import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { DataTableComponent } from './data-table.component';

interface TestRow {
  id: string;
  name: string;
}

describe('DataTableComponent', () => {
  let fixture: ComponentFixture<DataTableComponent<TestRow>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataTableComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(DataTableComponent<TestRow>);
    fixture.componentRef.setInput('columns', [{ key: 'id', label: 'ID' }]);
    fixture.componentRef.setInput('rows', []);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.nativeElement.remove();
  });

  it('memoizes displayed columns until its inputs change', () => {
    const component = fixture.componentInstance;
    const initialColumns = component.displayedColumns();

    expect(component.displayedColumns()).toBe(initialColumns);

    fixture.componentRef.setInput('actions', [
      { icon: 'edit', label: 'Edit', handler: (_row: TestRow) => {} },
    ]);
    fixture.detectChanges();

    const columnsWithActions = component.displayedColumns();
    expect(columnsWithActions).not.toBe(initialColumns);
    expect(columnsWithActions).toEqual(['id', 'actions']);
    expect(component.displayedColumns()).toBe(columnsWithActions);
  });

  it('adds row context to action names', () => {
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [
      { key: 'id', label: 'Admission #' },
      { key: 'name', label: 'Name' },
    ]);

    expect(
      component.getActionAriaLabel(
        { icon: 'edit', label: 'Edit', handler: (_row: TestRow) => {} },
        { id: 'S-42', name: 'Asha' },
      ),
    ).toBe('Edit record, Admission #: S-42, Name: Asha');
  });

  it('uses theme-aware high-contrast colors for primary actions and scrollbars', () => {
    const originalBodyClass = document.body.className;
    fixture.componentRef.setInput('rows', [{ id: 'S-42', name: 'Asha' }]);
    fixture.componentRef.setInput('actions', [
      { icon: 'edit', label: 'Edit', handler: (_row: TestRow) => {} },
    ]);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button[mat-icon-button]');
    const region: HTMLElement = fixture.nativeElement.querySelector('.table-wrapper');

    try {
      document.body.className = 'theme-light';
      expect(getComputedStyle(button).color).toBe('rgb(184, 64, 28)');
      expect(getComputedStyle(region).scrollbarColor).toBe('rgb(47, 95, 196) rgb(234, 234, 234)');

      document.body.className = 'theme-dark';
      expect(getComputedStyle(button).color).toBe('rgb(255, 156, 125)');
      expect(getComputedStyle(region).scrollbarColor).toBe('rgb(141, 178, 255) rgb(40, 50, 70)');
    } finally {
      document.body.className = originalBodyClass;
    }
  });

  it('adds keyboard access and scroll instructions only when the table overflows', async () => {
    const region: HTMLElement = fixture.nativeElement.querySelector('.table-wrapper');
    const table: HTMLTableElement = fixture.nativeElement.querySelector('.data-table');

    expect(region.hasAttribute('tabindex')).toBeFalse();
    expect(region.getAttribute('aria-label')).toBe('Records table');
    expect(region.querySelector('.table-scroll-hint')).toBeNull();

    region.style.width = '160px';
    table.style.width = '640px';
    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges();

    expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(region.getAttribute('aria-label')).toContain('horizontal scrolling');
    expect(region.querySelector('.table-scroll-hint')).not.toBeNull();

    region.style.width = '800px';
    table.style.width = '100%';
    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges();

    expect(region.hasAttribute('tabindex')).toBeFalse();
    expect(region.getAttribute('aria-label')).toBe('Records table');
    expect(region.querySelector('.table-scroll-hint')).toBeNull();
  });
});
