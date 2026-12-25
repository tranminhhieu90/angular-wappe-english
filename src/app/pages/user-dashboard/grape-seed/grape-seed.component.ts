import { UnitDto, UnitService, UnitsResponse } from '@/app/core/api/unit.service';
import { VideoDto, VideoService, VideosResponse } from '@/app/core/api/video.service';
import { CommonModule } from '@angular/common';
import { Component, computed, HostListener, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-grape-seed',
  imports: [CommonModule],
  templateUrl: './grape-seed.component.html',
  styleUrl: './grape-seed.component.scss',
})
export class GrapeSeedComponent implements OnInit, OnDestroy {
  private readonly unitService = inject(UnitService);
  private readonly videoService = inject(VideoService);
  private videoRequest?: Subscription;
  private playbackRequest?: Subscription;

  readonly units = signal<UnitDto[]>([]);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  readonly selectedUnit = signal<UnitDto | null>(null);
  readonly videos = signal<VideoDto[]>([]);
  readonly isLoadingVideos = signal(false);
  readonly videoError = signal<string | null>(null);
  readonly activeVideo = signal<VideoDto | null>(null);
  readonly openingVideoId = signal<number | null>(null);
  readonly playbackError = signal<string | null>(null);
  readonly videoPage = signal(1);
  readonly videoTotal = signal(0);
  readonly videoPageSize = 20;
  readonly videoPageCount = computed(() => Math.max(1, Math.ceil(this.videoTotal() / this.videoPageSize)));

  ngOnInit(): void {
    this.unitService.getMyUnits().subscribe({
      next: (response) => {
        const data = Array.isArray(response) ? response : ((response as UnitsResponse).data ?? []);
        this.units.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.error.set(err?.message ?? 'Không thể tải danh sách units.');
        this.isLoading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.videoRequest?.unsubscribe();
    this.playbackRequest?.unsubscribe();
    this.restorePageScroll();
  }

  @HostListener('document:keydown.escape')
  closeVideo(): void {
    if (!this.activeVideo()) return;

    this.activeVideo.set(null);
    this.restorePageScroll();
  }

  selectUnit(unit: UnitDto): void {
    this.videoRequest?.unsubscribe();
    this.playbackRequest?.unsubscribe();
    this.openingVideoId.set(null);
    this.playbackError.set(null);
    this.activeVideo.set(null);
    this.restorePageScroll();
    this.selectedUnit.set(unit);
    this.videoPage.set(1);
    this.videoTotal.set(0);
    this.loadVideos();
  }

  changeVideoPage(page: number): void {
    if (page < 1 || page > this.videoPageCount() || page === this.videoPage()) return;
    this.videoPage.set(page);
    this.loadVideos();
  }

  private loadVideos(): void {
    const unitId = this.selectedUnit()?.id;
    if (!unitId) return;
    this.videoRequest?.unsubscribe();
    this.videos.set([]);
    this.videoError.set(null);
    this.isLoadingVideos.set(true);
    this.videoRequest = this.videoService.getMyVideosByUnit(unitId, {
      page: this.videoPage(), limit: this.videoPageSize,
    }).subscribe({
      next: (response) => {
        const data = Array.isArray(response) ? response : ((response as VideosResponse).data ?? []);
        this.videos.set(data);
        this.videoTotal.set(Array.isArray(response) ? data.length : (response.meta?.total ?? data.length));
        this.isLoadingVideos.set(false);
      },
      error: (err) => {
        this.videoError.set(err?.message ?? 'Không thể tải danh sách video.');
        this.isLoadingVideos.set(false);
      },
    });
  }

  openVideo(video: VideoDto): void {
    const unitId = this.selectedUnit()?.id;
    if (!unitId || this.openingVideoId() !== null) return;
    this.playbackError.set(null);
    this.openingVideoId.set(video.id);
    this.playbackRequest?.unsubscribe();
    this.playbackRequest = this.videoService.getMyVideoPlaybackUrl(unitId, video.id).subscribe({
      next: ({ data }) => {
        this.activeVideo.set({ ...video, url: data.url });
        this.openingVideoId.set(null);
        document.body.style.overflow = 'hidden';
      },
      error: (err) => {
        this.playbackError.set(err?.message ?? 'Không thể phát video. Vui lòng thử lại.');
        this.openingVideoId.set(null);
      },
    });
  }

  formatDuration(duration?: number | null): string {
    if (!duration) return '';

    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  private restorePageScroll(): void {
    document.body.style.removeProperty('overflow');
  }
}
