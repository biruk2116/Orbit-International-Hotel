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

export const STAFF_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.HOTEL_MANAGER,
  ROLES.RECEPTIONIST,
  ROLES.HOUSEKEEPING,
  ROLES.RESTAURANT_STAFF,
];

export const getDefaultRouteForRole = (role) => {
  if (!role) return '/';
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
