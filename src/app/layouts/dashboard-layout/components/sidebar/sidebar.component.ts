import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TuiIcon } from '@taiga-ui/core';
import { SIDEBAR_MENU, SidebarItem } from './sidebar.config';
import { AuthService } from '@/app/core/api/auth.service';
import { Store } from '@ngrx/store';
import { authActions } from '@/app/store/auth/auth.actions';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TuiIcon],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  private readonly authService = inject(AuthService);
  private readonly store = inject(Store);

  @Input() isOpen = false;
  @Input() isCollapsed = false;
  @Output() close = new EventEmitter<void>();

  readonly menu: SidebarItem[] = SIDEBAR_MENU;
  readonly isLoggingOut = signal(false);
  logout(): void {
    if (this.isLoggingOut()) {
      return;
    }

    this.isLoggingOut.set(true);
    this.store.dispatch(authActions.logoutSucceeded());
    this.authService.logout().subscribe({
      error: () => {
        this.isLoggingOut.set(false);
      },
    });
  }
}
