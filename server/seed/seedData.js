const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const { ROLES, ROLE_DISPLAY_NAMES, ROLE_PERMISSIONS } = require('../config/roles');
const Role = require('../models/Role');
const User = require('../models/User');
const Staff = require('../models/Staff');
const Guest = require('../models/Guest');
const RoomCategory = require('../models/RoomCategory');
const Room = require('../models/Room');
const Reservation = require('../models/Reservation');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const HousekeepingTask = require('../models/HousekeepingTask');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const MenuItem = require('../models/MenuItem');
const RestaurantOrder = require('../models/RestaurantOrder');
const ServiceRequest = require('../models/ServiceRequest');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const HotelPolicy = require('../models/HotelPolicy');
const ExceptionApproval = require('../models/ExceptionApproval');
const ShiftReport = require('../models/ShiftReport');
const Department = require('../models/Department');
const SystemConfig = require('../models/SystemConfig');
const ServiceCatalogItem = require('../models/ServiceCatalogItem');
const SystemErrorLog = require('../models/SystemErrorLog');
const ActivityLog = require('../models/ActivityLog');

const seedDatabase = async () => {
  console.log('Seeding Orbit International Hotel database...');

  await Promise.all([
    Role.deleteMany({}),
    User.deleteMany({}),
    Staff.deleteMany({}),
    Guest.deleteMany({}),
    RoomCategory.deleteMany({}),
    Room.deleteMany({}),
    Reservation.deleteMany({}),
    Invoice.deleteMany({}),
    Payment.deleteMany({}),
    HousekeepingTask.deleteMany({}),
    MaintenanceRequest.deleteMany({}),
    MenuItem.deleteMany({}),
    RestaurantOrder.deleteMany({}),
    ServiceRequest.deleteMany({}),
    Review.deleteMany({}),
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
    HotelPolicy.deleteMany({}),
    ExceptionApproval.deleteMany({}),
    ShiftReport.deleteMany({}),
    Department.deleteMany({}),
    SystemConfig.deleteMany({}),
    ServiceCatalogItem.deleteMany({}),
    SystemErrorLog.deleteMany({}),
  ]);

  await Promise.all([
    HotelPolicy.create({ key: 'default' }),
    SystemConfig.create({ key: 'default' }),
    ServiceCatalogItem.insertMany([
      { code: 'SRV-SPA', name: 'Meridian Thermal Spa Ritual', department: 'housekeeping', feeType: 'flat', defaultPrice: 95, description: 'Private 60-minute thermal spa and aromatherapy session.' },
      { code: 'SRV-AIR', name: 'VIP Airport Chauffeur Transfer', department: 'front_desk', feeType: 'flat', defaultPrice: 65, description: 'Private luxury sedan airport pickup or drop-off.' },
      { code: 'SRV-LND', name: 'Express Same-Day Laundry & Pressing', department: 'housekeeping', feeType: 'flat', defaultPrice: 35, description: '4-hour express garment cleaning and steaming.' },
      { code: 'SRV-LCO', name: 'Extended Late Check-Out (Until 16:00)', department: 'front_desk', feeType: 'flat', defaultPrice: 55, description: 'Guaranteed late departure extension subject to occupancy.' },
      { code: 'SRV-WUP', name: 'Morning Wake-Up & Coffee Concierge', department: 'front_desk', feeType: 'complimentary', defaultPrice: 0, description: 'Scheduled concierge call with freshly brewed coffee.' },
    ]),
  ]);

  // 1. Roles
  const roleDescriptions = {
    [ROLES.SUPER_ADMIN]: 'Unrestricted system governance, role permissions, financials, and audit logs.',
    [ROLES.HOTEL_MANAGER]: 'Full operational oversight across rooms, reservations, staff, billing, and analytics.',
    [ROLES.RECEPTIONIST]: 'Front-desk check-in/out, walk-in reservations, room assignment, and guest billing.',
    [ROLES.HOUSEKEEPING]: 'Room cleaning queue, inspection workflow, and damage/maintenance reporting.',
    [ROLES.RESTAURANT_STAFF]: 'Menu management, room-service & dine-in order fulfillment, and folio billing.',
    [ROLES.GUEST]: 'Online reservations, dining orders, concierge requests, reviews, and profile.',
  };

  const createdRoles = await Role.insertMany(
    Object.values(ROLES).map((name) => ({
      name,
      displayName: ROLE_DISPLAY_NAMES[name],
      description: roleDescriptions[name],
      permissions: ROLE_PERMISSIONS[name],
      isSystem: true,
    }))
  );
  const roleMap = createdRoles.reduce((acc, r) => {
    acc[r.name] = r;
    return acc;
  }, {});

  // 2. Users (all 6 roles)
  const passwordHash = await bcrypt.hash('Orbit@2026', 10);

  const usersData = [
    { name: 'Alexander Sterling', email: 'superadmin@orbithotel.com', phone: '+1-800-555-0101', role: ROLES.SUPER_ADMIN },
    { name: 'Victoria Vance', email: 'manager@orbithotel.com', phone: '+1-800-555-0102', role: ROLES.HOTEL_MANAGER },
    { name: 'Julian Mercer', email: 'reception@orbithotel.com', phone: '+1-800-555-0103', role: ROLES.RECEPTIONIST },
    { name: 'Elena Rostova', email: 'housekeeping@orbithotel.com', phone: '+1-800-555-0104', role: ROLES.HOUSEKEEPING },
    { name: 'Marco Bellini', email: 'restaurant@orbithotel.com', phone: '+1-800-555-0105', role: ROLES.RESTAURANT_STAFF },
    { name: 'Sophia Laurent', email: 'guest@orbithotel.com', phone: '+1-415-555-0192', role: ROLES.GUEST },
    { name: 'Daniel K. Mensah', email: 'daniel.mensah@example.com', phone: '+44-20-7946-0921', role: ROLES.GUEST },
    { name: 'Amina Al-Mansoor', email: 'amina.mansoor@example.com', phone: '+971-50-555-8412', role: ROLES.GUEST },
  ];

  const createdUsers = await User.insertMany(
    usersData.map((u) => ({
      ...u,
      passwordHash,
      roleId: roleMap[u.role]._id,
      isActive: true,
      lastLogin: new Date(),
    }))
  );
  const userByEmail = createdUsers.reduce((acc, u) => {
    acc[u.email] = u;
    return acc;
  }, {});

  // 3. Staff profiles
  const createdStaff = await Staff.insertMany([
    {
      userId: userByEmail['superadmin@orbithotel.com']._id,
      employeeCode: 'ORB-EMP-001',
      department: 'executive',
      jobTitle: 'Chief Hospitality Officer',
      shift: 'morning',
      salary: 14500,
    },
    {
      userId: userByEmail['manager@orbithotel.com']._id,
      employeeCode: 'ORB-EMP-002',
      department: 'executive',
      jobTitle: 'General Hotel Manager',
      shift: 'morning',
      salary: 11200,
    },
    {
      userId: userByEmail['reception@orbithotel.com']._id,
      employeeCode: 'ORB-EMP-003',
      department: 'front_desk',
      jobTitle: 'Lead Front Desk Concierge',
      shift: 'morning',
      salary: 4800,
    },
    {
      userId: userByEmail['housekeeping@orbithotel.com']._id,
      employeeCode: 'ORB-EMP-004',
      department: 'housekeeping',
      jobTitle: 'Executive Housekeeper',
      shift: 'morning',
      salary: 4200,
    },
    {
      userId: userByEmail['restaurant@orbithotel.com']._id,
      employeeCode: 'ORB-EMP-005',
      department: 'food_beverage',
      jobTitle: 'Executive Sous Chef & Dining Lead',
      shift: 'afternoon',
      salary: 5900,
    },
  ]);

  const staffByCode = createdStaff.reduce((acc, s) => {
    acc[s.employeeCode] = s;
    return acc;
  }, {});

  await Department.insertMany([
    { code: 'executive', name: 'Administration', description: 'System governance, policy compliance, and executive leadership.', headStaffId: staffByCode['ORB-EMP-001']?._id, status: 'active' },
    { code: 'front_desk', name: 'Front Office', description: 'Reservations, guest arrivals/departures, concierge, and folios.', headStaffId: staffByCode['ORB-EMP-003']?._id, status: 'active' },
    { code: 'housekeeping', name: 'Housekeeping', description: 'Room turnover, suite inspections, laundry, and hygiene standards.', headStaffId: staffByCode['ORB-EMP-004']?._id, status: 'active' },
    { code: 'food_beverage', name: 'Restaurant & Dining', description: 'Culinary kitchen operations, signature hall, and 24h room service.', headStaffId: staffByCode['ORB-EMP-005']?._id, status: 'active' },
    { code: 'maintenance', name: 'Maintenance', description: 'Property engineering, electrical, HVAC, and facilities safety.', headStaffId: staffByCode['ORB-EMP-002']?._id, status: 'active' },
    { code: 'finance', name: 'Finance', description: 'Revenue reconciliation, billing audits, tax compliance, and refunds.', headStaffId: staffByCode['ORB-EMP-002']?._id, status: 'active' },
  ]);

  // 4. Guest profiles
  const guests = await Guest.insertMany([
    {
      userId: userByEmail['guest@orbithotel.com']._id,
      firstName: 'Sophia',
      lastName: 'Laurent',
      email: 'guest@orbithotel.com',
      phone: '+1-415-555-0192',
      nationality: 'France',
      idType: 'passport',
      idNumber: 'FR9948210',
      vipStatus: 'gold',
      loyaltyPoints: 1420,
      totalStays: 4,
      totalSpent: 6840,
      preferences: { bedPreference: 'King', pillowType: 'Feather Hypoallergenic', dietaryNotes: 'Pescatarian' },
    },
    {
      userId: userByEmail['daniel.mensah@example.com']._id,
      firstName: 'Daniel',
      lastName: 'Mensah',
      email: 'daniel.mensah@example.com',
      phone: '+44-20-7946-0921',
      nationality: 'United Kingdom',
      idType: 'passport',
      idNumber: 'UK5512038',
      vipStatus: 'silver',
      loyaltyPoints: 650,
      totalStays: 2,
      totalSpent: 2350,
    },
    {
      userId: userByEmail['amina.mansoor@example.com']._id,
      firstName: 'Amina',
      lastName: 'Al-Mansoor',
      email: 'amina.mansoor@example.com',
      phone: '+971-50-555-8412',
      nationality: 'United Arab Emirates',
      idType: 'passport',
      idNumber: 'AE8821044',
      vipStatus: 'platinum',
      loyaltyPoints: 3200,
      totalStays: 7,
      totalSpent: 19400,
    },
    {
      firstName: 'Marcus',
      lastName: 'Chen',
      email: 'marcus.chen@corporate.io',
      phone: '+65-8123-4490',
      nationality: 'Singapore',
      idType: 'passport',
      idNumber: 'SG7731902',
      vipStatus: 'standard',
      loyaltyPoints: 180,
      totalStays: 1,
      totalSpent: 890,
    },
  ]);

  // 5. Six Luxury Room Categories
  const categories = await RoomCategory.insertMany([
    {
      name: 'Standard Room',
      slug: 'standard-room',
      tagline: 'Refined comfort with bespoke brass accents and courtyard serenity',
      description: 'Thoughtfully proportioned sanctuary featuring Egyptian cotton linens, Italian marble rain shower, curated minibar, and dedicated espresso bar.',
      basePricePerNight: 210,
      maxAdults: 2,
      maxChildren: 1,
      sizeSqm: 32,
      bedType: 'Queen Bed',
      amenities: ['High-Speed Wi-Fi', 'Rain Shower', 'Nespresso Bar', '4K Smart TV', '24/7 Room Service', 'In-Room Safe'],
      images: ['/images/room-standard.jpg', '/images/hero-hotel.jpg'],
      featured: false,
    },
    {
      name: 'Deluxe Room',
      slug: 'deluxe-room',
      tagline: 'Elevated skyline vistas with private balcony and warm alabaster calm',
      description: 'Expansive king sanctuary bathed in golden-hour light, offering a private furnished balcony, soaking tub, and automated blackout drapery.',
      basePricePerNight: 320,
      maxAdults: 2,
      maxChildren: 2,
      sizeSqm: 44,
      bedType: 'King Bed',
      amenities: ['Private Balcony', 'Deep Soaking Tub', 'High-Speed Wi-Fi', 'Nespresso Bar', 'Pillow Menu', 'Turn-down Service'],
      images: ['/images/room-deluxe.jpg', '/images/room-standard.jpg'],
      featured: true,
    },
    {
      name: 'Executive Room',
      slug: 'executive-room',
      tagline: 'Tailored for discerning leaders with private lounge and executive study',
      description: 'Designed for seamless productivity and restorative sleep, complete with walnut executive desk, complimentary Club Lounge access, and garment pressing.',
      basePricePerNight: 430,
      maxAdults: 2,
      maxChildren: 1,
      sizeSqm: 54,
      bedType: 'King Bed',
      amenities: ['Club Lounge Access', 'Executive Workspace', 'Complimentary Breakfast', 'Express Laundry', 'Panoramic Windows', 'Bose Audio'],
      images: ['/images/room-executive.jpg', '/images/room-deluxe.jpg'],
      featured: true,
    },
    {
      name: 'Family Room',
      slug: 'family-room',
      tagline: 'Generous two-zone accommodation crafted for memorable family stays',
      description: 'Dual sleeping zones with one king suite and twin beds, spacious dining nook, children welcome amenities, and dual marble vanities.',
      basePricePerNight: 480,
      maxAdults: 4,
      maxChildren: 3,
      sizeSqm: 68,
      bedType: '1 King + 2 Twin Beds',
      amenities: ['Connecting Living Zone', 'Dual Bathrooms', 'Kid-Friendly Welcome Kit', '4K Smart TVs', 'Mini Kitchenette', 'Complimentary Breakfast'],
      images: ['/images/room-deluxe.jpg', '/images/room-standard.jpg'],
      featured: false,
    },
    {
      name: 'Junior Suite',
      slug: 'junior-suite',
      tagline: 'Open-plan residential elegance with salon seating and skyline terrace',
      description: 'A harmonious blend of bedroom sanctuary and private entertaining lounge, featuring bespoke navy velvet seating and artisanal refreshment bar.',
      basePricePerNight: 620,
      maxAdults: 3,
      maxChildren: 2,
      sizeSqm: 76,
      bedType: 'California King',
      amenities: ['Separate Living Salon', 'Club Lounge Access', 'Airport Chauffeur (1-way)', 'Soaking Tub', 'Sommelier Minibar', '24/7 Butler Chat'],
      images: ['/images/room-executive.jpg', '/images/room-presidential.jpg'],
      featured: true,
    },
    {
      name: 'Presidential Suite',
      slug: 'presidential-suite',
      tagline: 'Our crowning penthouse residence with private dining salon and butler service',
      description: 'Spanning the top floor with panoramic twilight views, travertine fireplace, grand dining salon for six, private wellness bar, and dedicated 24-hour butler.',
      basePricePerNight: 1450,
      maxAdults: 4,
      maxChildren: 2,
      sizeSqm: 165,
      bedType: 'Master Emperor King',
      amenities: ['24/7 Dedicated Butler', 'Private Dining Salon', 'Panoramic Sky Terrace', 'Marble Fireplace', 'Roundtrip Chauffeur', 'Spa Suite Access'],
      images: ['/images/room-presidential.jpg', '/images/room-executive.jpg', '/images/dining-restaurant.jpg'],
      featured: true,
    },
  ]);

  const catMap = categories.reduce((acc, c) => {
    acc[c.name] = c;
    return acc;
  }, {});

  // 6. 18 Rooms across floors 2-7
  const roomsSpec = [
    { roomNumber: '201', floor: 2, cat: 'Standard Room', status: 'available', cleaningStatus: 'ready_for_guest', viewType: 'Garden Courtyard' },
    { roomNumber: '202', floor: 2, cat: 'Standard Room', status: 'occupied', cleaningStatus: 'clean', viewType: 'Garden Courtyard' },
    { roomNumber: '203', floor: 2, cat: 'Standard Room', status: 'available', cleaningStatus: 'dirty', viewType: 'Atrium View' },
    { roomNumber: '301', floor: 3, cat: 'Deluxe Room', status: 'occupied', cleaningStatus: 'clean', viewType: 'City Skyline View' },
    { roomNumber: '302', floor: 3, cat: 'Deluxe Room', status: 'reserved', cleaningStatus: 'ready_for_guest', viewType: 'City Skyline View' },
    { roomNumber: '303', floor: 3, cat: 'Deluxe Room', status: 'available', cleaningStatus: 'ready_for_guest', viewType: 'Marina View' },
    { roomNumber: '304', floor: 3, cat: 'Deluxe Room', status: 'maintenance', cleaningStatus: 'dirty', viewType: 'City Skyline View', maintenanceNotes: 'Smart thermostat calibration' },
    { roomNumber: '401', floor: 4, cat: 'Executive Room', status: 'occupied', cleaningStatus: 'clean', viewType: 'Financial District Skyline' },
    { roomNumber: '402', floor: 4, cat: 'Executive Room', status: 'available', cleaningStatus: 'inspected', viewType: 'Financial District Skyline' },
    { roomNumber: '403', floor: 4, cat: 'Executive Room', status: 'reserved', cleaningStatus: 'ready_for_guest', viewType: 'Boulevard View' },
    { roomNumber: '501', floor: 5, cat: 'Family Room', status: 'available', cleaningStatus: 'ready_for_guest', viewType: 'Park & Pool View' },
    { roomNumber: '502', floor: 5, cat: 'Family Room', status: 'occupied', cleaningStatus: 'clean', viewType: 'Park & Pool View' },
    { roomNumber: '503', floor: 5, cat: 'Family Room', status: 'available', cleaningStatus: 'cleaning_in_progress', viewType: 'Garden Terrace' },
    { roomNumber: '601', floor: 6, cat: 'Junior Suite', status: 'available', cleaningStatus: 'ready_for_guest', viewType: 'Panoramic Sunset View' },
    { roomNumber: '602', floor: 6, cat: 'Junior Suite', status: 'reserved', cleaningStatus: 'ready_for_guest', viewType: 'Panoramic Sunset View' },
    { roomNumber: '603', floor: 6, cat: 'Junior Suite', status: 'available', cleaningStatus: 'inspected', viewType: 'Harbor Skyline' },
    { roomNumber: '701', floor: 7, cat: 'Presidential Suite', status: 'available', cleaningStatus: 'ready_for_guest', viewType: '360° Penthouse Skyline' },
    { roomNumber: '702', floor: 7, cat: 'Presidential Suite', status: 'occupied', cleaningStatus: 'clean', viewType: '360° Penthouse Skyline' },
  ];

  const createdRooms = await Room.insertMany(
    roomsSpec.map((r) => ({
      roomNumber: r.roomNumber,
      floor: r.floor,
      categoryId: catMap[r.cat]._id,
      status: r.status,
      cleaningStatus: r.cleaningStatus,
      viewType: r.viewType,
      maintenanceNotes: r.maintenanceNotes || '',
      images: catMap[r.cat].images,
      amenities: catMap[r.cat].amenities,
    }))
  );
  const roomByNum = createdRooms.reduce((acc, r) => {
    acc[r.roomNumber] = r;
    return acc;
  }, {});

  // 7. Reservations + Invoices + Payments across historical months & today
  const now = new Date();
  const addDays = (base, d) => {
    const dt = new Date(base);
    dt.setDate(dt.getDate() + d);
    return dt;
  };
  const monthsAgo = (m, d = 10) => {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, d);
    return dt;
  };

  const reservationsData = [
    {
      ref: 'ORB-2601-1001',
      guest: guests[0],
      room: roomByNum['301'],
      checkIn: addDays(now, -1),
      checkOut: addDays(now, 2),
      nights: 3,
      status: 'checked_in',
      paymentStatus: 'partial',
      paidAmount: 500,
      method: 'card',
      source: 'online',
      createdAt: addDays(now, -5),
    },
    {
      ref: 'ORB-2601-1002',
      guest: guests[2],
      room: roomByNum['702'],
      checkIn: addDays(now, -2),
      checkOut: now,
      nights: 2,
      status: 'checked_in',
      paymentStatus: 'paid',
      paidAmount: 3248,
      method: 'bank_transfer',
      source: 'corporate',
      createdAt: addDays(now, -10),
    },
    {
      ref: 'ORB-2601-1003',
      guest: guests[1],
      room: roomByNum['302'],
      checkIn: now,
      checkOut: addDays(now, 3),
      nights: 3,
      status: 'confirmed',
      paymentStatus: 'unpaid',
      paidAmount: 0,
      method: 'card',
      source: 'online',
      createdAt: addDays(now, -3),
    },
    {
      ref: 'ORB-2601-1004',
      guest: guests[3],
      room: roomByNum['403'],
      checkIn: now,
      checkOut: addDays(now, 2),
      nights: 2,
      status: 'confirmed',
      paymentStatus: 'paid',
      paidAmount: 963.2,
      method: 'mobile',
      source: 'walk_in',
      createdAt: addDays(now, -1),
    },
    {
      ref: 'ORB-2601-1005',
      guest: guests[0],
      room: roomByNum['602'],
      checkIn: addDays(now, 4),
      checkOut: addDays(now, 7),
      nights: 3,
      status: 'pending',
      paymentStatus: 'unpaid',
      paidAmount: 0,
      method: 'card',
      source: 'online',
      createdAt: now,
    },
    // Historical reservations for rich analytics charts
    {
      ref: 'ORB-2511-0891',
      guest: guests[2],
      room: roomByNum['701'],
      checkIn: monthsAgo(1, 5),
      checkOut: monthsAgo(1, 9),
      nights: 4,
      status: 'checked_out',
      paymentStatus: 'paid',
      paidAmount: 6496,
      method: 'card',
      source: 'corporate',
      createdAt: monthsAgo(1, 2),
    },
    {
      ref: 'ORB-2510-0744',
      guest: guests[0],
      room: roomByNum['601'],
      checkIn: monthsAgo(2, 12),
      checkOut: monthsAgo(2, 16),
      nights: 4,
      status: 'checked_out',
      paymentStatus: 'paid',
      paidAmount: 2777.6,
      method: 'card',
      source: 'online',
      createdAt: monthsAgo(2, 8),
    },
    {
      ref: 'ORB-2509-0620',
      guest: guests[1],
      room: roomByNum['401'],
      checkIn: monthsAgo(3, 18),
      checkOut: monthsAgo(3, 21),
      nights: 3,
      status: 'checked_out',
      paymentStatus: 'paid',
      paidAmount: 1444.8,
      method: 'cash',
      source: 'walk_in',
      createdAt: monthsAgo(3, 17),
    },
    {
      ref: 'ORB-2508-0512',
      guest: guests[3],
      room: roomByNum['201'],
      checkIn: monthsAgo(4, 9),
      checkOut: monthsAgo(4, 12),
      nights: 3,
      status: 'checked_out',
      paymentStatus: 'paid',
      paidAmount: 705.6,
      method: 'bank_transfer',
      source: 'online',
      createdAt: monthsAgo(4, 4),
    },
    {
      ref: 'ORB-2512-0930',
      guest: guests[1],
      room: roomByNum['501'],
      checkIn: addDays(now, -6),
      checkOut: addDays(now, -4),
      nights: 2,
      status: 'cancelled',
      paymentStatus: 'unpaid',
      paidAmount: 0,
      method: 'card',
      source: 'online',
      createdAt: addDays(now, -12),
    },
  ];

  const receptionist = userByEmail['reception@orbithotel.com'];
  const seededReservations = [];

  for (let i = 0; i < reservationsData.length; i++) {
    const rd = reservationsData[i];
    const cat = categories.find((c) => c._id.equals(rd.room.categoryId));
    const rate = cat.basePricePerNight;
    const roomCharges = Number((rate * rd.nights).toFixed(2));
    const taxAmount = Number((roomCharges * 0.12).toFixed(2));
    const totalAmount = Number((roomCharges + taxAmount).toFixed(2));

    const resDoc = await Reservation.create({
      bookingRef: rd.ref,
      guestId: rd.guest._id,
      userId: rd.guest.userId || null,
      roomId: rd.room._id,
      categoryId: cat._id,
      checkIn: rd.checkIn,
      checkOut: rd.checkOut,
      nights: rd.nights,
      adults: 2,
      children: 0,
      ratePerNight: rate,
      roomCharges,
      taxAmount,
      discountAmount: 0,
      totalAmount,
      status: rd.status,
      paymentStatus: rd.paymentStatus,
      source: rd.source,
      specialRequests: i === 0 ? 'High floor, extra feather pillows, late checkout if possible' : '',
      checkedInAt: rd.status === 'checked_in' || rd.status === 'checked_out' ? rd.checkIn : undefined,
      checkedOutAt: rd.status === 'checked_out' ? rd.checkOut : undefined,
      cancelledAt: rd.status === 'cancelled' ? addDays(now, -7) : undefined,
      cancellationReason: rd.status === 'cancelled' ? 'Flight rescheduled' : '',
      createdBy: receptionist._id,
      createdAt: rd.createdAt,
      history: [{ status: rd.status, changedBy: receptionist._id, note: 'Seeded reservation' }],
    });
    seededReservations.push(resDoc);

    if (rd.status !== 'cancelled') {
      const paidAmt = rd.paymentStatus === 'paid' ? totalAmount : rd.paidAmount;
      const balanceDue = Number(Math.max(0, totalAmount - paidAmt).toFixed(2));
      const inv = await Invoice.create({
        invoiceNumber: `INV-2601-${1001 + i}`,
        reservationId: resDoc._id,
        guestId: rd.guest._id,
        roomCharges,
        restaurantCharges: 0,
        serviceCharges: 0,
        subtotal: roomCharges,
        discountAmount: 0,
        taxRate: 0.12,
        taxAmount,
        totalAmount,
        paidAmount: paidAmt,
        balanceDue,
        status: rd.paymentStatus,
        lineItems: [
          {
            type: 'room',
            description: `Room ${rd.room.roomNumber} (${cat.name}) × ${rd.nights} night(s)`,
            quantity: rd.nights,
            unitPrice: rate,
            amount: roomCharges,
            referenceId: resDoc._id,
          },
        ],
        issuedAt: rd.createdAt,
        dueDate: rd.checkOut,
      });

      if (paidAmt > 0) {
        await Payment.create({
          receiptNumber: `RCT-2601-${2001 + i}`,
          invoiceId: inv._id,
          reservationId: resDoc._id,
          guestId: rd.guest._id,
          amount: paidAmt,
          method: rd.method,
          referenceCode: `TXN-${90010 + i}`,
          status: 'completed',
          recordedBy: receptionist._id,
          paidAt: rd.createdAt,
        });
      }
    }
  }

  // 8. Housekeeping Tasks
  const housekeeper = userByEmail['housekeeping@orbithotel.com'];
  const manager = userByEmail['manager@orbithotel.com'];
  await HousekeepingTask.insertMany([
    {
      roomId: roomByNum['203']._id,
      assignedTo: housekeeper._id,
      assignedBy: manager._id,
      taskType: 'checkout_clean',
      priority: 'high',
      cleaningStatus: 'dirty',
      notes: 'Full linen change and minibar restock',
    },
    {
      roomId: roomByNum['503']._id,
      assignedTo: housekeeper._id,
      assignedBy: manager._id,
      taskType: 'deep_clean',
      priority: 'normal',
      cleaningStatus: 'cleaning_in_progress',
      startedAt: new Date(),
      notes: 'Steam sanitize sofa and carpet',
    },
    {
      roomId: roomByNum['402']._id,
      assignedTo: housekeeper._id,
      assignedBy: manager._id,
      taskType: 'inspection',
      priority: 'normal',
      cleaningStatus: 'inspected',
      completedAt: new Date(),
      inspectedAt: new Date(),
    },
    {
      roomId: roomByNum['202']._id,
      assignedTo: housekeeper._id,
      assignedBy: receptionist._id,
      taskType: 'daily_refresh',
      priority: 'low',
      cleaningStatus: 'clean',
      completedAt: new Date(),
    },
  ]);

  // 9. Maintenance Requests
  await MaintenanceRequest.insertMany([
    {
      ticketNumber: 'MNT-2601-3001',
      roomId: roomByNum['304']._id,
      title: 'Smart Thermostat Calibration Required',
      description: 'Room climate panel displays 2°C offset compared to ambient sensor.',
      category: 'hvac',
      severity: 'high',
      status: 'in_progress',
      reportedBy: housekeeper._id,
      assignedTo: manager._id,
      estimatedCost: 140,
    },
    {
      ticketNumber: 'MNT-2601-3002',
      roomId: roomByNum['203']._id,
      title: 'Brass Sconce Dimmer Flicker',
      description: 'Right bedside brass wall lamp flickers below 30% dim level.',
      category: 'electrical',
      severity: 'low',
      status: 'open',
      reportedBy: housekeeper._id,
      estimatedCost: 65,
    },
  ]);

  // 10. Restaurant Menu Items
  const menuItems = await MenuItem.insertMany([
    {
      name: 'Orbit Champagne & Smoked Salmon Benedict',
      category: 'breakfast',
      description: 'Poached organic eggs, Norwegian smoked salmon, toasted brioche, champagne hollandaise.',
      price: 28,
      prepTimeMinutes: 18,
      dietaryTags: ['Signature'],
      image: '/images/dining-restaurant.jpg',
      isFeatured: true,
    },
    {
      name: 'Truffle Burrata & Heirloom Fig',
      category: 'appetizers',
      description: 'Creamy Pugliese burrata, roasted figs, aged balsamic reduction, charred sourdough.',
      price: 24,
      prepTimeMinutes: 12,
      dietaryTags: ['Vegetarian', 'Gluten-Free Option'],
      image: '/images/dining-restaurant.jpg',
      isFeatured: true,
    },
    {
      name: 'Herb-Crusted Rack of Lamb',
      category: 'mains',
      description: 'Pasture-raised lamb rack, pomme puree, glazed heirloom carrots, rosemary jus.',
      price: 58,
      prepTimeMinutes: 28,
      dietaryTags: ['Chef Special', 'Gluten-Free'],
      image: '/images/dining-restaurant.jpg',
      isFeatured: true,
    },
    {
      name: 'Pan-Seared Chilean Sea Bass',
      category: 'mains',
      description: 'Saffron beurre blanc, braised fennel, crispy capers, wilted baby spinach.',
      price: 52,
      prepTimeMinutes: 24,
      dietaryTags: ['Gluten-Free', 'Pescatarian'],
      image: '/images/dining-restaurant.jpg',
    },
    {
      name: '24K Valrhona Chocolate Fondant',
      category: 'desserts',
      description: 'Warm molten dark chocolate cake, Madagascar vanilla bean gelato, gold leaf.',
      price: 22,
      prepTimeMinutes: 16,
      dietaryTags: ['Vegetarian'],
      image: '/images/dining-restaurant.jpg',
    },
    {
      name: 'Meridian Gold Old Fashioned',
      category: 'wines_spirits',
      description: 'Small-batch reserve bourbon, saffron demerara, aromatic orange bitters.',
      price: 21,
      prepTimeMinutes: 5,
      dietaryTags: ['Signature Cocktail'],
      image: '/images/dining-restaurant.jpg',
    },
    {
      name: 'Cold-Pressed Citrus & Ginger Elixir',
      category: 'beverages',
      description: 'Blood orange, Meyer lemon, organic turmeric, and sparkling mineral water.',
      price: 12,
      prepTimeMinutes: 5,
      dietaryTags: ['Vegan', 'Wellness'],
      image: '/images/dining-restaurant.jpg',
    },
  ]);

  // 11. Restaurant Orders
  await RestaurantOrder.insertMany([
    {
      orderNumber: 'ORD-2601-4001',
      guestId: guests[0]._id,
      userId: guests[0].userId,
      reservationId: seededReservations[0]._id,
      roomId: roomByNum['301']._id,
      orderType: 'room_service',
      items: [
        { menuItemId: menuItems[2]._id, name: menuItems[2].name, quantity: 1, unitPrice: 58, subtotal: 58 },
        { menuItemId: menuItems[4]._id, name: menuItems[4].name, quantity: 1, unitPrice: 22, subtotal: 22 },
      ],
      subtotal: 80,
      taxAmount: 8,
      totalAmount: 88,
      status: 'preparing',
      chargeToRoom: true,
      billedToInvoice: false,
      paymentStatus: 'charged_to_room',
      specialInstructions: 'Please deliver at 8:00 PM',
    },
    {
      orderNumber: 'ORD-2601-4002',
      guestId: guests[2]._id,
      userId: guests[2].userId,
      reservationId: seededReservations[1]._id,
      roomId: roomByNum['702']._id,
      orderType: 'dine_in',
      tableNumber: 'T-04',
      items: [
        { menuItemId: menuItems[3]._id, name: menuItems[3].name, quantity: 2, unitPrice: 52, subtotal: 104 },
      ],
      subtotal: 104,
      taxAmount: 10.4,
      totalAmount: 114.4,
      status: 'delivered',
      chargeToRoom: false,
      paymentStatus: 'paid',
      deliveredAt: new Date(),
    },
  ]);

  // 12. Service Requests
  await ServiceRequest.insertMany([
    {
      requestNumber: 'SRV-2601-5001',
      guestId: guests[0]._id,
      userId: guests[0].userId,
      reservationId: seededReservations[0]._id,
      roomId: roomByNum['301']._id,
      type: 'airport_transfer',
      title: 'Chauffeur Sedan to International Terminal',
      description: 'Need Mercedes S-Class pickup at 10:30 AM on checkout day.',
      priority: 'high',
      chargeAmount: 95,
      status: 'in_progress',
      assignedTo: receptionist._id,
    },
    {
      requestNumber: 'SRV-2601-5002',
      guestId: guests[2]._id,
      userId: guests[2].userId,
      reservationId: seededReservations[1]._id,
      roomId: roomByNum['702']._id,
      type: 'extra_amenities',
      title: 'Additional Hypoallergenic Pillows & Steamer',
      description: 'Requesting two extra firm pillows and garment steamer.',
      priority: 'normal',
      status: 'open',
    },
  ]);

  // 13. Reviews
  await Review.insertMany([
    {
      guestId: guests[0]._id,
      userId: guests[0].userId,
      categoryId: catMap['Junior Suite']._id,
      rating: 5,
      title: 'Unmatched Parisian-caliber elegance and attentive staff',
      comment: 'From the champagne welcome to the bespoke pillow menu and spotless Junior Suite terrace, Orbit International Hotel sets the gold standard.',
      staffResponse: 'Thank you Sophia! It is always a privilege welcoming you back to Orbit International.',
    },
    {
      guestId: guests[2]._id,
      userId: guests[2].userId,
      categoryId: catMap['Presidential Suite']._id,
      rating: 5,
      title: 'Flawless Presidential Suite stay & private dining',
      comment: 'Our private dinner arranged by Chef Marco in the suite salon was unforgettable. Seamless check-in and tranquil skyline views.',
    },
    {
      guestId: guests[1]._id,
      userId: guests[1].userId,
      categoryId: catMap['Executive Room']._id,
      rating: 4,
      title: 'Ideal for executive travel with wonderful Club Lounge',
      comment: 'Quiet workspace, fast Wi-Fi, and wonderful morning breakfast selection. Will certainly return on my next London-Meridian trip.',
    },
  ]);

  // 14. Notifications & Activity Logs
  await Notification.insertMany([
    {
      recipientRoles: [ROLES.RECEPTIONIST, ROLES.HOTEL_MANAGER, ROLES.SUPER_ADMIN],
      type: 'upcoming_checkin',
      title: 'Today Arrivals Ready',
      message: '2 confirmed reservations scheduled for check-in today (Rooms 302 and 403).',
      link: '/portal/reception',
    },
    {
      recipientRoles: [ROLES.HOUSEKEEPING, ROLES.HOTEL_MANAGER],
      type: 'housekeeping_assignment',
      title: 'Priority Cleaning: Room 203',
      message: 'Checkout turnover cleaning queued for Room 203.',
      link: '/portal/housekeeping',
    },
    {
      recipientRoles: [ROLES.RESTAURANT_STAFF],
      type: 'restaurant_order',
      title: 'Room Service Order ORD-2601-4001',
      message: 'Room 301 ordered Herb-Crusted Rack of Lamb & Chocolate Fondant.',
      link: '/portal/restaurant',
    },
  ]);

  await ActivityLog.insertMany([
    {
      actorId: receptionist._id,
      actorName: receptionist.name,
      actorRole: receptionist.role,
      action: 'CHECK_IN_GUEST',
      module: 'reception',
      description: 'Checked in Sophia Laurent into Deluxe Room 301 (ORB-2601-1001)',
    },
    {
      actorId: housekeeper._id,
      actorName: housekeeper.name,
      actorRole: housekeeper.role,
      action: 'INSPECT_ROOM',
      module: 'housekeeping',
      description: 'Completed quality inspection for Executive Room 402',
    },
    {
      actorId: manager._id,
      actorName: manager.name,
      actorRole: manager.role,
      action: 'CREATE_STAFF',
      module: 'staff',
      description: 'Verified shift schedules for Front Desk and Housekeeping teams',
    },
  ]);

  console.log('Database seeded successfully with Orbit International Hotel operational data.');
};

const seedIfEmpty = async () => {
  const count = await User.countDocuments();
  if (count === 0) {
    await seedDatabase();
  }
};

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, seedIfEmpty };
