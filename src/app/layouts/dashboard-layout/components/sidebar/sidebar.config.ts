export interface SidebarItem {
  label: string;
  icon: string;
  link: string;
}

export const SIDEBAR_MENU: SidebarItem[] = [
  { label: 'Quản lý Unit', icon: '@tui.layers', link: '/dashboard/units' },
  { label: 'Quản lý Video', icon: '@tui.video', link: '/dashboard/videos' },
  { label: 'Quản lý người dùng', icon: '@tui.users', link: '/dashboard/users' },
  { label: 'Hồ sơ', icon: '@tui.circle-user', link: '/dashboard/profile' },
];
