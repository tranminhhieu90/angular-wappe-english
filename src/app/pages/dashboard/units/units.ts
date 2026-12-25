import { CommonModule } from '@angular/common';
import { Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UnitDto, UnitPayload, UnitService } from '@/app/core/api/unit.service';

@Component({
  selector: 'app-units',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './units.html',
  styleUrl: './units.scss',
})
export class UnitsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly unitService = inject(UnitService);
  @ViewChild('thumbnailInput') thumbnailInput?: ElementRef<HTMLInputElement>;
  readonly units = signal<UnitDto[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly pageSize = 20;
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize)));
  readonly editingId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  selectedThumbnail: File | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: [''],
    order_index: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.loadUnits();
  }

  loadUnits(): void {
    this.isLoading.set(true);
    this.unitService.getUnits({ page: this.page(), limit: this.pageSize }).subscribe({
      next: (res) => {
        this.units.set(res.data ?? []);
        this.total.set(res.meta?.total ?? res.data.length);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.message ?? 'Không thể tải danh sách unit.');
        this.isLoading.set(false);
      },
    });
  }

  startCreate(): void {
    this.editingId.set(null);
    this.selectedThumbnail = null;
    if (this.thumbnailInput) this.thumbnailInput.nativeElement.value = '';
    this.form.reset({ name: '', description: '', order_index: 0 });
    this.errorMessage.set(null);
  }

  startEdit(unit: UnitDto): void {
    this.editingId.set(unit.id);
    this.selectedThumbnail = null;
    if (this.thumbnailInput) this.thumbnailInput.nativeElement.value = '';
    this.clearMessages();
    this.form.setValue({
      name: unit.name,
      description: unit.description ?? '',
      order_index: unit.order_index ?? 0,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onThumbnailChange(event: Event): void {
    this.selectedThumbnail = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  submit(): void {
    if (this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }
    this.isSaving.set(true);
    this.clearMessages();
    const payload: UnitPayload = { ...this.form.getRawValue(), thumbnail: this.selectedThumbnail };
    const request =
      this.editingId() === null
        ? this.unitService.createUnit(payload)
        : this.unitService.updateUnit(this.editingId()!, payload);
    request.subscribe({
      next: () => {
        this.successMessage.set(this.editingId() === null ? 'Đã tạo unit.' : 'Đã cập nhật unit.');
        this.startCreate();
        this.page.set(1);
        this.loadUnits();
        this.isSaving.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.message ?? 'Không thể lưu unit.');
        this.isSaving.set(false);
      },
    });
  }

  remove(unit: UnitDto): void {
    if (!confirm(`Xóa unit “${unit.name}”?`)) return;
    this.unitService.deleteUnit(unit.id).subscribe({
      next: () => {
        this.successMessage.set('Đã xóa unit.');
        if (this.units().length === 1 && this.page() > 1) this.page.update((page) => page - 1);
        this.loadUnits();
      },
      error: (err) => this.errorMessage.set(err.message ?? 'Không thể xóa unit.'),
    });
  }

  changePage(page: number): void {
    this.page.set(page);
    this.loadUnits();
  }

  private clearMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }
}
