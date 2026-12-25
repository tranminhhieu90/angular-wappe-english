import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { concatMap, from, Subject, Subscription, takeUntil, toArray } from 'rxjs';

import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi, GridOptions, GridReadyEvent } from 'ag-grid-community';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { UnitDto, UnitService } from '@/app/core/api/unit.service';
import { UserDto, UserService } from '@/app/core/api/user.service';

interface User {
  id: number;
  userName: string;
  email: string;
  role: string;
  isEmailConfirmed: boolean;
}

@Component({
  selector: 'app-users',
  imports: [AgGridAngular, FormsModule, TranslocoModule],
  templateUrl: './users.html',
  styleUrl: './users.scss',
})
export class UsersComponent implements OnInit, OnDestroy {
  private readonly translocoService = inject(TranslocoService);
  private readonly userService = inject(UserService);
  private readonly unitService = inject(UnitService);
  private readonly destroy$ = new Subject<void>();
  private gridApi?: GridApi<User>;
  private usersRequest?: Subscription;
  private unitsRequest?: Subscription;
  private assignmentsRequest?: Subscription;

  readonly isLoading = signal(false);
  readonly isSavingAssignments = signal(false);
  readonly isLoadingAssignments = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly message = signal<string | null>(null);
  readonly rowData = signal<User[]>([]);
  readonly units = signal<UnitDto[]>([]);
  readonly unitsPage = signal(1);
  readonly unitsTotal = signal(0);
  readonly selectedUser = signal<User | null>(null);
  readonly assignedIds = signal<Set<number>>(new Set());
  readonly draftAssignedIds = signal<Set<number>>(new Set());
  readonly searchTerm = signal('');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly pageSize = 20;

  columnDefs: ColDef<User>[] = [];

  readonly gridOptions: GridOptions<User> = {
    domLayout: 'autoHeight',
    defaultColDef: { sortable: true, resizable: true, flex: 1 },
    pagination: false,
    animateRows: true,
    rowSelection: { mode: 'singleRow', checkboxes: false, enableClickSelection: true },
    onGridReady: (event: GridReadyEvent<User>) => {
      this.gridApi = event.api;
    },
    onSelectionChanged: (event) => {
      const user = event.api.getSelectedRows()[0] ?? null;
      this.selectUser(user);
    },
  };

  ngOnInit(): void {
    let isFirstLoad = true;
    this.translocoService
      .selectTranslation()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.columnDefs = this.buildColumnDefs();
        if (this.gridApi) this.gridApi.setGridOption('columnDefs', this.columnDefs);
        if (isFirstLoad) {
          this.loadUnits();
          this.loadUsers();
          isFirstLoad = false;
        }
      });
  }

  ngOnDestroy(): void {
    this.usersRequest?.unsubscribe();
    this.unitsRequest?.unsubscribe();
    this.assignmentsRequest?.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private buildColumnDefs(): ColDef<User>[] {
    const t = (key: string) => this.translocoService.translate(key);
    return [
      { field: 'id', headerName: t('users.columns.id'), minWidth: 80, maxWidth: 100 },
      { field: 'userName', headerName: t('users.columns.full_name'), minWidth: 160 },
      { field: 'email', headerName: t('users.columns.email'), minWidth: 220 },
      { field: 'role', headerName: t('users.columns.role'), minWidth: 120, maxWidth: 140 },
      {
        field: 'isEmailConfirmed',
        headerName: t('users.columns.is_email_confirmed'),
        minWidth: 160,
        valueFormatter: (params) => (params.value ? t('users.confirmed') : t('users.notConfirmed')),
      },
    ];
  }

  loadUsers(page = this.page()): void {
    this.usersRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.usersRequest = this.userService
      .getUsers({ page, limit: this.pageSize, search: this.searchTerm().trim() || undefined })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.page.set(res.meta.page);
          this.total.set(res.meta.total);
          this.rowData.set(
            res.data.map((dto: UserDto) => ({
              id: dto.id,
              userName: dto.userName,
              email: dto.email,
              role: dto.role,
              isEmailConfirmed: dto.isEmailConfirmed,
            })),
          );
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.message ?? 'Không thể tải danh sách user.');
          this.isLoading.set(false);
        },
      });
  }

  loadUnits(page = this.unitsPage()): void {
    this.unitsRequest?.unsubscribe();
    this.unitsRequest = this.unitService.getUnits({ page, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
      next: (res) => {
        this.unitsPage.set(res.meta?.page ?? page);
        this.unitsTotal.set(res.meta?.total ?? res.data.length);
        this.units.set(res.data ?? []);
      },
      error: (err) => this.errorMessage.set(err?.message ?? 'Không thể tải danh sách Unit.'),
    });
  }

  changeUnitsPage(page: number): void {
    const count = Math.max(1, Math.ceil(this.unitsTotal() / this.pageSize));
    if (page < 1 || page > count) return;
    this.loadUnits(page);
  }

  unitsPageCount(): number {
    return Math.max(1, Math.ceil(this.unitsTotal() / this.pageSize));
  }

  applySearch(): void {
    this.page.set(1);
    this.loadUsers(1);
  }

  changePage(page: number): void {
    if (page < 1 || page > this.pageCount()) return;
    this.loadUsers(page);
  }

  pageCount(): number {
    return Math.max(1, Math.ceil(this.total() / this.pageSize));
  }

  selectUser(user: User | null): void {
    this.assignmentsRequest?.unsubscribe();
    this.selectedUser.set(user);
    this.message.set(null);
    this.errorMessage.set(null);
    this.assignedIds.set(new Set());
    this.draftAssignedIds.set(new Set());
    this.isLoadingAssignments.set(false);
    if (user && user.role === 'user') this.loadAssignments(user.id);
  }

  private loadAssignments(userId: number): void {
    this.assignmentsRequest?.unsubscribe();
    this.isLoadingAssignments.set(true);
    this.assignmentsRequest = this.userService
      .getAssignedUnits(userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (this.selectedUser()?.id !== userId) return;
          const ids = new Set((res.data ?? []).map((item) => item.unit_id));
          this.assignedIds.set(ids);
          this.draftAssignedIds.set(new Set(ids));
          this.isLoadingAssignments.set(false);
        },
        error: (err) => {
          if (this.selectedUser()?.id !== userId) return;
          this.errorMessage.set(err?.message ?? 'Không thể tải Unit đã gán.');
          this.isLoadingAssignments.set(false);
        },
      });
  }

  isDraftAssigned(unitId: number): boolean {
    return this.draftAssignedIds().has(unitId);
  }

  toggleUnit(unitId: number, checked: boolean): void {
    const next = new Set(this.draftAssignedIds());
    if (checked) next.add(unitId);
    else next.delete(unitId);
    this.draftAssignedIds.set(next);
  }

  saveAssignments(): void {
    const user = this.selectedUser();
    if (!user || user.role !== 'user' || this.isSavingAssignments() || this.isLoadingAssignments()) return;
    const current = this.assignedIds();
    const draft = this.draftAssignedIds();
    const requests = [
      ...[...draft].filter((id) => !current.has(id)).map((id) => this.userService.assignUnit(user.id, id)),
      ...[...current].filter((id) => !draft.has(id)).map((id) => this.userService.revokeUnit(user.id, id)),
    ];
    if (!requests.length) {
      this.message.set('Quyền Unit không có thay đổi.');
      return;
    }
    this.isSavingAssignments.set(true);
    this.errorMessage.set(null);
    from(requests)
      .pipe(concatMap((request) => request), toArray(), takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          if (this.selectedUser()?.id === user.id) {
            this.assignedIds.set(new Set(draft));
            this.message.set('Đã cập nhật Unit cho user.');
          }
          this.isSavingAssignments.set(false);
        },
        error: (err) => {
          if (this.selectedUser()?.id === user.id) {
            this.errorMessage.set(err?.message ?? 'Không thể cập nhật Unit cho user.');
            this.loadAssignments(user.id);
          }
          this.isSavingAssignments.set(false);
        },
      });
  }
}
