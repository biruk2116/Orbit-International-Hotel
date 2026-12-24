export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  HOTEL_MANAGER: 'hotel_manager',
  RECEPTIONIST: 'receptionist',
  GUEST: 'guest',
  HOUSEKEEPING: 'housekeeping',
  RESTAURANT_STAFF: 'restaurant_staff',
};

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.HOTEL_MANAGER]: 'Hotel Manager',
  [ROLES.RECEPTIONIST]: 'Receptionist',
  [ROLES.GUEST]: 'Guest',
  [ROLES.HOUSEKEEPING]: 'Housekeeping Staff',
  [ROLES.RESTAURANT_STAFF]: 'Restaurant Staff',
};

export const ROLE_WORKFLOWS = {
  [ROLES.SUPER_ADMIN]: {
    title: 'Super Admin',
    summary: 'System-wide telemetry, policies, exception approvals, staff governance & reports.',
    workflows: [
      { label: 'Overview KPIs', to: '/portal' },
      { label: 'Policies & Approvals', to: '/portal/policies' },
      { label: 'Shift Reconciliation', to: '/portal/shifts' },
    ],
  },
  [ROLES.HOTEL_MANAGER]: {
    title: 'Hotel Manager',
    summary: 'Daily occupancy, exception approvals, shift reconciliation & team oversight.',
    workflows: [
      { label: 'Revenue & Occupancy', to: '/portal' },
      { label: 'Approvals & Policy', to: '/portal/policies' },
      { label: 'Shift Handover', to: '/portal/shifts' },
    ],
  },
  [ROLES.RECEPTIONIST]: {
    title: 'Receptionist',
    summary: 'Front-desk check-in/out, walk-ins, room assignment, folio payments & shift logs.',
    workflows: [
      { label: 'Front Desk', to: '/portal/reception' },
      { label: 'Reservations', to: '/portal/reservations' },
      { label: 'Shift Handover', to: '/portal/shifts' },
    ],
  },
  [ROLES.HOUSEKEEPING]: {
    title: 'Housekeeping Staff',
    summary: 'Room turnover queue, inspection readiness & maintenance issue tickets.',
    workflows: [
      { label: 'Cleaning Queue', to: '/portal/housekeeping' },
      { label: 'Room Status', to: '/portal/rooms' },
      { label: 'Maintenance', to: '/portal/maintenance' },
    ],
  },
  [ROLES.RESTAURANT_STAFF]: {
    title: 'Restaurant Staff',
    summary: 'Kitchen order prep, digital menu control & room-folio dining charges.',
    workflows: [
      { label: 'Kitchen Queue & Menu', to: '/portal/restaurant' },
      { label: 'Room Charges', to: '/portal/billing' },
      { label: 'Ops Overview', to: '/portal' },
    ],
  },
  [ROLES.GUEST]: {
    title: 'Guest Account',
    summary: 'Manage stays, order 24h room service, request concierge & download PDF invoices.',
    workflows: [
      { label: 'My Bookings', to: '/guest/bookings' },
      { label: 'Room Service', to: '/guest/dining' },
      { label: 'Concierge Desk', to: '/guest/requests' },
    ],
  },
};

export const STAFF_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.HOTEL_MANAGER,
  ROLES.RECEPTIONIST,
  ROLES.HOUSEKEEPING,
  ROLES.RESTAURANT_STAFF,
];

export const getDefaultRouteForRole = (role) => {
  if (!role) return '/';
  if (role === ROLES.SUPER_ADMIN) return '/admin';
  if (role === ROLES.GUEST) return '/guest';
  if (role === ROLES.RECEPTIONIST) return '/portal/reception';
  if (role === ROLES.HOUSEKEEPING) return '/portal/housekeeping';
  if (role === ROLES.RESTAURANT_STAFF) return '/portal/restaurant';
  return '/portal';
};

export const PORTAL_NAV_ITEMS = [
  {
    label: 'Dashboard',
    to: '/portal',
    icon: 'LayoutDashboard',
    roles: STAFF_ROLES,
    exact: true,
  },
  {
    label: 'Front Desk',
    to: '/portal/reception',
    icon: 'ConciergeBell',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
  },
  {
    label: 'Reservations',
    to: '/portal/reservations',
    icon: 'CalendarCheck',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
  },
  {
    label: 'Rooms & Suites',
    to: '/portal/rooms',
    icon: 'BedDouble',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
  },
  {
    label: 'Housekeeping',
    to: '/portal/housekeeping',
    icon: 'Sparkles',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
  },
  {
    label: 'Maintenance',
    to: '/portal/maintenance',
    icon: 'Wrench',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
  },
  {
    label: 'Restaurant & Dining',
    to: '/portal/restaurant',
    icon: 'UtensilsCrossed',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RESTAURANT_STAFF],
  },
  {
    label: 'Billing & Payments',
    to: '/portal/billing',
    icon: 'CreditCard',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.RESTAURANT_STAFF],
  },
  {
    label: 'Service Requests',
    to: '/portal/service-requests',
    icon: 'BellRing',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
  },
  {
    label: 'Guests CRM',
    to: '/portal/guests',
    icon: 'Users',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
  },
  {
    label: 'Staff & Activity',
    to: '/portal/staff',
    icon: 'UserCog',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
  },
  {
    label: 'Reports & Export',
    to: '/portal/reports',
    icon: 'BarChart3',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
  },
  {
    label: 'Guest Reviews',
    to: '/portal/reviews',
    icon: 'Star',
    roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
  },
  {
    label: 'Roles & Access',
    to: '/portal/roles',
    icon: 'ShieldCheck',
    roles: [ROLES.SUPER_ADMIN],
  },
];

export const GUEST_NAV_ITEMS = [
  { label: 'Overview', to: '/guest', icon: 'LayoutDashboard', exact: true },
  { label: 'My Bookings', to: '/guest/bookings', icon: 'CalendarCheck' },
  { label: 'Room Service', to: '/guest/dining', icon: 'UtensilsCrossed' },
  { label: 'Concierge Requests', to: '/guest/requests', icon: 'BellRing' },
  { label: 'My Profile', to: '/guest/profile', icon: 'User' },
];

export const PORTAL_NAV_GROUPS = [
  {
    section: 'MAIN',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        to: '/portal',
        icon: 'LayoutDashboard',
        roles: STAFF_ROLES,
        exact: true,
      },
      {
        id: 'reservations-group',
        label: 'Reservations',
        icon: 'CalendarCheck',
        roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
        children: [
          {
            label: 'Front Desk',
            to: '/portal/reception',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
          },
          {
            label: 'All Bookings',
            to: '/portal/reservations',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
          },
          {
            label: 'Guests CRM',
            to: '/portal/guests',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
          },
        ],
      },
      {
        id: 'rooms-group',
        label: 'Rooms & Care',
        icon: 'BedDouble',
        roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
        children: [
          {
            label: 'Rooms & Suites',
            to: '/portal/rooms',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
          },
          {
            label: 'Housekeeping',
            to: '/portal/housekeeping',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
          },
          {
            label: 'Maintenance',
            to: '/portal/maintenance',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
          },
          {
            label: 'Service Requests',
            to: '/portal/service-requests',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
          },
        ],
      },
      {
        id: 'finance-group',
        label: 'Income & Dining',
        icon: 'BarChart3',
        roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.RESTAURANT_STAFF],
        children: [
          {
            label: 'Restaurant & Dining',
            to: '/portal/restaurant',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RESTAURANT_STAFF],
          },
          {
            label: 'Billing & Payments',
            to: '/portal/billing',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.RESTAURANT_STAFF],
          },
          {
            label: 'Reports & Export',
            to: '/portal/reports',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
          },
          {
            label: 'Shift Reconciliation',
            to: '/portal/shifts',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
          },
        ],
      },
    ],
  },
  {
    section: 'SETTINGS',
    items: [
      {
        id: 'reviews',
        label: 'Guest Reviews',
        to: '/portal/reviews',
        icon: 'Star',
        roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
      },
      {
        id: 'management-group',
        label: 'Settings',
        icon: 'Settings',
        roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
        children: [
          {
            label: 'Policies & Approvals',
            to: '/portal/policies',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
          },
          {
            label: 'Staff & Activity',
            to: '/portal/staff',
            roles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
          },
          {
            label: 'Roles & Access',
            to: '/portal/roles',
            roles: [ROLES.SUPER_ADMIN],
          },
        ],
      },
    ],
  },
];

export const GUEST_NAV_GROUPS = [
  {
    section: 'MAIN',
    items: [
      { id: 'overview', label: 'Overview', to: '/guest', icon: 'LayoutDashboard', exact: true },
      { id: 'bookings', label: 'My Bookings', to: '/guest/bookings', icon: 'CalendarCheck' },
      { id: 'dining', label: 'Room Service', to: '/guest/dining', icon: 'UtensilsCrossed' },
      { id: 'requests', label: 'Concierge', to: '/guest/requests', icon: 'BellRing' },
    ],
  },
  {
    section: 'SETTINGS',
    items: [
      { id: 'profile', label: 'My Profile', to: '/guest/profile', icon: 'User' },
    ],
  },
];

export const ADMIN_NAV_GROUPS = [
  {
    section: 'OVERVIEW',
    items: [
      { id: 'admin-dash', label: 'Dashboard', to: '/admin', icon: 'LayoutDashboard', exact: true },
      { id: 'admin-notifs', label: 'System Notifications', to: '/admin/notifications', icon: 'Bell' },
    ],
  },
  {
    section: 'USER MANAGEMENT',
    items: [
      { id: 'admin-staff', label: 'Staff Accounts', to: '/admin/staff', icon: 'Users' },
      { id: 'admin-roles', label: 'Roles & Permissions', to: '/admin/roles', icon: 'ShieldCheck' },
      { id: 'admin-acct-act', label: 'Account Activity', to: '/admin/account-activity', icon: 'Activity' },
    ],
  },
  {
    section: 'HOTEL MANAGEMENT',
    items: [
      { id: 'admin-hotel', label: 'Hotel Information', to: '/admin/hotel-info', icon: 'Building2' },
      { id: 'admin-rooms', label: 'Rooms & Categories', to: '/admin/rooms', icon: 'BedDouble' },
      { id: 'admin-depts', label: 'Departments', to: '/admin/departments', icon: 'Briefcase' },
      { id: 'admin-services', label: 'Service Configuration', to: '/admin/services', icon: 'SlidersHorizontal' },
    ],
  },
  {
    section: 'SYSTEM ADMINISTRATION',
    items: [
      { id: 'admin-settings', label: 'System Settings', to: '/admin/settings', icon: 'Settings' },
      { id: 'admin-audit', label: 'Audit Logs', to: '/admin/audit-logs', icon: 'FileText' },
      { id: 'admin-health', label: 'System Health', to: '/admin/health', icon: 'HeartPulse' },
      { id: 'admin-reports', label: 'Reports & Export', to: '/admin/reports', icon: 'BarChart3' },
    ],
  },
  {
    section: 'ACCOUNT',
    items: [
      { id: 'admin-profile', label: 'My Profile', to: '/admin/profile', icon: 'User' },
      { id: 'admin-site', label: 'Public Hotel Site', to: '/', icon: 'ExternalLink', exact: true },
      { id: 'admin-logout', label: 'Sign Out', action: 'logout', icon: 'LogOut' },
    ],
  },
];

export const getNavGroupsForRole = (mode, role) => {
  if (mode === 'admin') return ADMIN_NAV_GROUPS;
  if (mode === 'guest') return GUEST_NAV_GROUPS;
  return PORTAL_NAV_GROUPS.map((group) => {
    const items = group.items
      .filter((item) => !item.roles || item.roles.includes(role))
      .map((item) => {
        if (!item.children) return item;
        const allowedChildren = item.children.filter(
          (child) => !child.roles || child.roles.includes(role)
        );
        if (allowedChildren.length === 0) return null;
        if (allowedChildren.length === 1) {
          return {
            ...item,
            label: allowedChildren[0].label,
            to: allowedChildren[0].to,
            children: undefined,
          };
        }
        return { ...item, children: allowedChildren };
      })
      .filter(Boolean);

    return { ...group, items };
  }).filter((group) => group.items.length > 0);
};
