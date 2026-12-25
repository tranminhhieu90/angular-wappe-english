import { CommonModule } from '@angular/common';
import { Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { UnitDto, UnitService } from '@/app/core/api/unit.service';
import { VideoDto, VideoPayload, VideoService } from '@/app/core/api/video.service';

@Component({
  selector: 'app-videos',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './videos.html',
  styleUrl: './videos.scss',
})
export class VideosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly unitService = inject(UnitService);
  private readonly videoService = inject(VideoService);
  @ViewChild('videoInput') videoInput?: ElementRef<HTMLInputElement>;
  @ViewChild('thumbnailInput') thumbnailInput?: ElementRef<HTMLInputElement>;
  readonly units = signal<UnitDto[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly pageSize = 20;
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize)));
  readonly videos = signal<VideoDto[]>([]);
  readonly selectedUnitId = signal<number | null>(null);
  readonly searchTitle = signal('');
  readonly appliedSearchTitle = signal('');
  private videosRequest?: Subscription;
  readonly editingId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  selectedVideo: File | null = null;
  selectedThumbnail: File | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: [''],
    unit_id: [0, [Validators.required, Validators.min(1)]],
    order_index: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.unitService.getUnits({ limit: 1000 }).subscribe({
      next: (res) => {
        this.units.set(res.data ?? []);
        const first = res.data?.[0]?.id;
        if (first) {
          this.selectedUnitId.set(first);
          this.form.controls.unit_id.setValue(first);
          this.loadVideos(first);
        }
      },
      error: (err) => this.errorMessage.set(err.message ?? 'Không thể tải danh sách unit.'),
    });
  }

  onFilterChange(event: Event): void {
    const id = Number((event.target as HTMLSelectElement).value);
    this.selectedUnitId.set(id || null);
    this.videos.set([]);
    this.page.set(1);
    this.searchTitle.set('');
    this.appliedSearchTitle.set('');
    if (id) this.loadVideos(id);
  }

  onSearch(event: Event): void {
    this.searchTitle.set((event.target as HTMLInputElement).value);
  }

  applySearch(): void {
    this.appliedSearchTitle.set(this.searchTitle().trim());
    this.page.set(1);
    this.loadVideos();
  }

  loadVideos(unitId = this.selectedUnitId()): void {
    if (!unitId) return;
    this.videosRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.videosRequest = this.videoService
      .getVideosByUnit(unitId, { page: this.page(), limit: this.pageSize, title: this.appliedSearchTitle() })
      .subscribe({
        next: (res) => {
          this.videos.set(res.data ?? []);
          this.total.set(res.meta?.total ?? res.data.length);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err.message ?? 'Không thể tải danh sách video.');
          this.isLoading.set(false);
        },
      });
  }

  startCreate(): void {
    this.editingId.set(null);
    this.selectedVideo = null;
    this.selectedThumbnail = null;
    if (this.videoInput) this.videoInput.nativeElement.value = '';
    if (this.thumbnailInput) this.thumbnailInput.nativeElement.value = '';
    this.form.reset({
      title: '',
      description: '',
      unit_id: this.selectedUnitId() ?? 0,
      order_index: 0,
    });
    this.errorMessage.set(null);
  }

  startEdit(video: VideoDto): void {
    this.editingId.set(video.id);
    this.selectedVideo = null;
    this.selectedThumbnail = null;
    if (this.videoInput) this.videoInput.nativeElement.value = '';
    if (this.thumbnailInput) this.thumbnailInput.nativeElement.value = '';
    this.form.setValue({
      title: video.title,
      description: video.description ?? '',
      unit_id: video.unit_id,
      order_index: video.order_index ?? 0,
    });
    this.errorMessage.set(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onVideoChange(event: Event): void {
    this.selectedVideo = (event.target as HTMLInputElement).files?.[0] ?? null;
  }
  onThumbnailChange(event: Event): void {
    this.selectedThumbnail = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  submit(): void {
    if (this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.editingId() === null && !this.selectedVideo) {
      this.errorMessage.set('Hãy chọn file video.');
      return;
    }
    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    const payload: VideoPayload = {
      ...this.form.getRawValue(),
      video: this.selectedVideo,
      thumbnail: this.selectedThumbnail,
    };
    const request =
      this.editingId() === null
        ? this.videoService.createVideo(payload)
        : this.videoService.updateVideo(this.editingId()!, payload);
    request.subscribe({
      next: () => {
        this.successMessage.set(this.editingId() === null ? 'Đã tạo video.' : 'Đã cập nhật video.');
        const unitId = payload.unit_id;
        this.selectedUnitId.set(unitId);
        this.startCreate();
        this.page.set(1);
        this.loadVideos(unitId);
        this.isSaving.set(false);
      },
      error: (err) => {
        if (err.status === 503 && err.error?.message?.startsWith('Đã lưu thay đổi')) {
          this.selectedUnitId.set(payload.unit_id);
          this.loadVideos(payload.unit_id);
        }
        this.errorMessage.set(err.error?.message ?? err.message ?? 'Không thể lưu video.');
        this.isSaving.set(false);
      },
    });
  }

  changePage(page: number): void {
    if (page < 1 || page > this.pageCount() || page === this.page()) return;
    this.page.set(page);
    this.loadVideos();
  }

  remove(video: VideoDto): void {
    if (!confirm(`Xóa video “${video.title}”?`)) return;
    this.videoService.deleteVideo(video.id).subscribe({
      next: () => {
        this.successMessage.set('Đã xóa video.');
        if (this.videos().length === 1 && this.page() > 1) this.page.update((page) => page - 1);
        this.loadVideos();
      },
      error: (err) => {
        if (err.status === 503 && err.error?.message?.startsWith('Đã lưu thay đổi')) {
          if (this.videos().length === 1 && this.page() > 1) this.page.update((page) => page - 1);
          this.loadVideos();
        }
        this.errorMessage.set(err.error?.message ?? err.message ?? 'Không thể xóa video.');
      },
    });
  }
}
