export interface SidebarItem {
  label: string;
  icon: string;
  link: string;
  exact?: boolean;
  soft?: boolean;
}

export const SIDEBAR_MENU: SidebarItem[] = [
  { label: 'GrapeSeed', icon: '@tui.grape', link: '/user-dashboard/grape-seed' },
];
