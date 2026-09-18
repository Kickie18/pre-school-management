import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoaderComponent } from './loader.component';
import { LoaderService } from '../../../core/services/loader.service';

describe('LoaderComponent', () => {
  let fixture: ComponentFixture<LoaderComponent>;
  let loaderService: LoaderService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LoaderComponent] }).compileComponents();
    fixture = TestBed.createComponent(LoaderComponent);
    loaderService = TestBed.inject(LoaderService);
  });

  it('hides progress bar when not loading', () => {
    fixture.detectChanges();
    const bar = fixture.nativeElement.querySelector('mat-progress-bar');
    expect(bar).toBeNull();
  });

  it('shows progress bar while loading', () => {
    loaderService.show();
    fixture.detectChanges();
    const bar = fixture.nativeElement.querySelector('mat-progress-bar');
    expect(bar).not.toBeNull();
  });
});
