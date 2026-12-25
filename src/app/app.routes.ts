// app.routes.ts
// app.routes.ts
import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '', // Khi vào "/"
    pathMatch: 'full',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomeComponent),
    title: 'Trang chủ | Wapple Engish',
  },
  {
    path: 'signup',
    loadComponent: () => import('./pages/signup/signup.component').then((m) => m.SignupComponent),
    title: 'Đăng ký | Wapple Engish',
  },
  {
    path: 'login', // /login
    loadComponent: () => import('./pages/login/login').then((m) => m.LoginComponent),
    title: 'Đăng nhập | Wapple Engish',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./pages/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent,
      ),
    title: 'Reset passowrd | Wapple Engish',
  },
  {
    path: 'dashboard',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./layouts/dashboard-layout/dashboard-layout').then((m) => m.DashboardLayoutComponent),
    title: 'Dashboard | Wapple Engish',
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'units' },
      { path: 'access', pathMatch: 'full', redirectTo: 'users' },
      {
        path: 'profile', // /dashboard/profile
        loadComponent: () =>
          import('./pages/dashboard/profile/profile').then((m) => m.ProfileComponent),
        title: 'Profile | Wapple Engish',
      },
      {
        path: 'units',
        loadComponent: () => import('./pages/dashboard/units/units').then((m) => m.UnitsComponent),
        title: 'Quản lý Unit | Wapple English',
      },
      {
        path: 'videos',
        loadComponent: () =>
          import('./pages/dashboard/videos/videos').then((m) => m.VideosComponent),
        title: 'Quản lý Video | Wapple English',
      },
      {
        path: 'users', // /dashboard/users
        loadComponent: () => import('./pages/dashboard/users/users').then((m) => m.UsersComponent),
        title: 'User Management | Wapple Engish',
      },
    ],
  },
  {
    path: 'user-dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layouts/user-layout/user-layout').then((m) => m.UserLayoutComponent),
    title: 'Dashboard | Wapple Engish',
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'grape-seed',
      },
      {
        path: 'grape-seed',
        loadComponent: () =>
          import('./pages/user-dashboard/grape-seed/grape-seed.component').then(
            (m) => m.GrapeSeedComponent,
          ),
        title: 'GrapeSeed | Wapple Engish',
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/other-page/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: '404 Not Found | Wapple Engish',
  },
];
