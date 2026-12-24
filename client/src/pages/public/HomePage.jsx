import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useHotelConfig } from '../../context/HotelConfigContext';
import { useSocket } from '../../context/SocketContext';
import {
  BRAND_CONFIG,
  GALLERY_ITEMS,
  HERO_SLIDES,
  HOTEL_GALLERY_IMAGES,
} from '../../config/media';
import HeroCarousel from '../../components/home/HeroCarousel';
import GalleryCard from '../../components/home/GalleryCard';
import RoomCard from '../../components/rooms/RoomCard';
import SectionHeading from '../../components/common/SectionHeading';
import FormInput from '../../components/common/FormInput';
import { PrimaryButton, SecondaryButton } from '../../components/common/Button';
import { scrollToSectionById } from '../../components/layout/PublicNavbar';

const MENU_CATEGORY_LABELS = {
  all: 'All',
  breakfast: 'Breakfast',
  appetizers: 'Appetizers',
  mains: 'Mains',
  desserts: 'Desserts',
  beverages: 'Beverages',
  wines_spirits: 'Wines & Spirits',
};

export default function HomePage() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const hotelConfig = useHotelConfig();
  const { addToast } = useSocket();

  const [categories, setCategories] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [activeMenuCat, setActiveMenuCat] = useState('all');
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ averageRating: 4.9, totalReviews: 0 });

  // Gallery Lightbox
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Contact Form
  const [contact, setContact] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [contactErrors, setContactErrors] = useState({});
  const [sendingContact, setSendingContact] = useState(false);

  // Load real backend data
  useEffect(() => {
    api.get('/room-categories?activeOnly=true').then((res) => {
      setCategories(res.data?.data?.categories || []);
    }).catch(() => {});

    api.get('/rooms?limit=30').then((res) => {
      setRooms(res.data?.data || []);
    }).catch(() => {});

    api.get('/restaurant/menu?availableOnly=true').then((res) => {
      setMenuItems(res.data?.data?.items || []);
    }).catch(() => {});

    api.get('/reviews?limit=3').then((res) => {
      setReviews(res.data?.data || []);
      if (res.data?.stats) setReviewStats(res.data.stats);
    }).catch(() => {});
  }, []);

  // Support direct hash links like /#rooms, /#contact, or navigation from other pages
  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.replace('#', '');
    const timer = setTimeout(() => {
      scrollToSectionById(targetId);
    }, 80);
    return () => clearTimeout(timer);
  }, [location.hash]);

  // Keyboard navigation for gallery lightbox
  const openLightbox = (index) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const prevLightbox = useCallback(() => {
    setLightboxIndex((idx) => (idx === null ? null : (idx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length));
  }, []);

  const nextLightbox = useCallback(() => {
    setLightboxIndex((idx) => (idx === null ? null : (idx + 1) % GALLERY_ITEMS.length));
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') prevLightbox();
      if (e.key === 'ArrowRight') nextLightbox();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, prevLightbox, nextLightbox]);

  // Map one sample available room ID per category for direct booking / detail links
  const roomByCategoryId = useMemo(() => {
    const map = {};
    rooms.forEach((r) => {
      const catId = r.categoryId?._id;
      if (catId && !map[catId]) {
        map[catId] = r._id;
      }
    });
    return map;
  }, [rooms]);

  const filteredDishes = useMemo(() => {
    const list = activeMenuCat === 'all'
      ? menuItems
      : menuItems.filter((item) => item.category === activeMenuCat);
    return list.slice(0, 6);
  }, [menuItems, activeMenuCat]);

  const validateContact = () => {
    const errs = {};
    if (contact.name.trim().length < 2) errs.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) errs.email = 'Please enter a valid email address.';
    if (contact.subject.trim().length < 3) errs.subject = 'Please enter a brief subject.';
    if (contact.message.trim().length < 10) errs.message = 'Please enter at least 10 characters.';
    setContactErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (!validateContact()) return;
    setSendingContact(true);
    try {
      await api.post('/contact', contact);
      addToast({ title: 'Inquiry Sent', message: 'Our concierge desk will respond shortly.', type: 'success' });
      setContact({ name: '', email: '', phone: '', subject: '', message: '' });
      setContactErrors({});
    } catch (err) {
      addToast({ title: 'Unable to send', message: err.message, type: 'error' });
    } finally {
      setSendingContact(false);
    }
  };

  const activeGalleryItem = lightboxIndex !== null ? GALLERY_ITEMS[lightboxIndex] : null;

  return (
    <div className="bg-[var(--bg-main)] text-[var(--text-primary)] transition-colors duration-300">
      {/* 1. Full-Screen Centered Cinematic Hero Carousel */}
      <HeroCarousel slides={HERO_SLIDES} intervalMs={5000}>
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="animate-hero-enter inline-flex items-center gap-2.5 rounded-full border border-[#D4AF72]/40 bg-[#101114]/50 px-4 py-1.5 backdrop-blur-sm">
            <img
              src={BRAND_CONFIG.logos.emblemLight}
              alt={BRAND_CONFIG.name}
              className="h-5 w-5 object-contain"
            />
            <span className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF72]">
              {BRAND_CONFIG.name}
            </span>
          </div>

          <p className="animate-hero-enter mt-4 font-serif text-lg italic tracking-wide text-[#E3C38B] sm:text-xl">
            {BRAND_CONFIG.tagline}
          </p>

          <h1 className="animate-hero-enter type-hero-heading mt-3 text-[#FAF9F6] drop-shadow-sm">
            Refined Luxury &amp; Timeless Hospitality
          </h1>

          <p className="animate-hero-enter type-hero-subtitle mt-5 max-w-2xl font-sans font-normal text-[#FAF9F6]/90">
            Discover tranquil skyline suites, sunlit signature dining, and attentive 24-hour concierge care crafted for discerning travelers.
          </p>

          <div className="animate-hero-enter mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link to="/rooms">
              <PrimaryButton size="lg" className="min-w-[175px]">
                Book Your Stay
              </PrimaryButton>
            </Link>
            <a
              href="/#story"
              onClick={(e) => {
                e.preventDefault();
                scrollToSectionById('story');
                window.history.replaceState(null, '', '/#story');
              }}
              className="inline-flex min-w-[175px] items-center justify-center gap-2 rounded-lg border border-white/35 bg-[#101114]/40 px-6 py-3 text-[14px] sm:text-[15px] font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:border-[#D4AF72] hover:bg-[#101114]/65 hover:text-[#D4AF72]"
            >
              Our Story <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </HeroCarousel>

      {/* 2. Our Story (#story) */}
      <section
        id="story"
        className="section-anchor border-b border-[var(--border-color)] bg-[var(--bg-main)] py-14 lg:py-16 transition-colors duration-300"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="order-2 lg:order-1">
            <p className="type-section-label text-[var(--accent-primary)]">
              Our Story
            </p>
            <h2 className="type-section-heading mt-2 text-[var(--text-primary)]">
              A Sanctuary Crafted Around Thoughtful Hospitality
            </h2>
            <p className="mt-3.5 text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Founded with a singular dedication to warm, attentive service, {BRAND_CONFIG.name} blends timeless architectural grace with contemporary international comfort. Every balcony, dining table, and suite is curated to feel effortlessly restorative.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
              From seamless arrival and personalized pillow menus to around-the-clock culinary and concierge care, our philosophy remains simple: true luxury lies in calm precision and genuine human warmth.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[var(--border-color)] pt-5">
              <div>
                <p className="font-serif text-2xl font-semibold text-[var(--accent-primary)] sm:text-3xl">
                  {categories.length || 6}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">Suite Tiers</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold text-[var(--accent-primary)] sm:text-3xl">
                  24/7
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">Concierge Desk</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold text-[var(--accent-primary)] sm:text-3xl">
                  {reviewStats.averageRating || '4.9'} ★
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">Guest Rating</p>
              </div>
            </div>
          </div>

          <div className="order-1 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-sm lg:order-2">
            <img
              src={HOTEL_GALLERY_IMAGES.twilight}
              alt={`${BRAND_CONFIG.name} architectural entrance`}
              loading="lazy"
              className="h-72 w-full object-cover sm:h-[380px]"
            />
          </div>
        </div>
      </section>

      {/* 3. Rooms Showcase (#rooms) */}
      <section
        id="rooms"
        className="section-anchor bg-[var(--bg-secondary)] py-14 lg:py-16 transition-colors duration-300"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Accommodations"
            title="Rooms & Luxury Suites"
            subtitle="Explore real-time availability, architectural layouts, and direct rates across our six accommodation tiers."
            action={
              <Link
                to="/rooms"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--accent-primary)] transition hover:underline"
              >
                Explore All Rooms <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <RoomCard
                key={cat._id}
                category={cat}
                sampleRoomId={roomByCategoryId[cat._id]}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Dining Section (#menu) */}
      <section
        id="menu"
        className="section-anchor border-y border-[var(--border-color)] bg-[var(--bg-main)] py-14 lg:py-16 transition-colors duration-300"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-sm">
              <img
                src={HOTEL_GALLERY_IMAGES.diningHall}
                alt={`${BRAND_CONFIG.name} dining hall`}
                loading="lazy"
                className="h-72 w-full object-cover sm:h-[380px]"
              />
            </div>

            <div>
              <p className="type-section-label text-[var(--accent-primary)]">
                Culinary Experience
              </p>
              <h2 className="type-section-heading mt-2 text-[var(--text-primary)]">
                Signature Dining &amp; Room Service
              </h2>
              <p className="mt-3.5 text-[15px] sm:text-[16px] leading-relaxed text-[var(--text-secondary)]">
                Dine in our sunlit restaurant hall or enjoy chef-prepared seasonal selections delivered directly to your room folio 24 hours a day.
              </p>

              {/* Category Pills */}
              <div className="mt-6 flex flex-wrap gap-2">
                {Object.entries(MENU_CATEGORY_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveMenuCat(key)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                      activeMenuCat === key
                        ? 'bg-[var(--accent-primary)] text-[#101114]'
                        : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Featured Dishes */}
              <div className="mt-6 divide-y divide-[var(--border-color)] rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
                {filteredDishes.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[var(--text-secondary)]">
                    No featured dishes in this category yet.
                  </p>
                ) : (
                  filteredDishes.map((dish) => (
                    <div key={dish._id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">{dish.name}</p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                          {dish.description}
                        </p>
                      </div>
                      <span className="shrink-0 font-serif text-[20px] font-semibold text-[var(--accent-primary)] tabular-nums">
                        ${dish.price}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/dining">
                  <PrimaryButton icon={UtensilsCrossed}>View Full Menu</PrimaryButton>
                </Link>
                <Link to={isAuthenticated ? '/guest/dining' : '/dining'}>
                  <SecondaryButton>Order Room Service</SecondaryButton>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interactive Gallery (#gallery) */}
      <section
        id="gallery"
        className="section-anchor bg-[var(--bg-secondary)] py-14 lg:py-16 transition-colors duration-300"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Visual Portfolio"
            title="Inside Orbit International Hotel"
            subtitle="Explore our architecture, dining rooms, and tranquil guest suites. Select any photograph for a fullscreen view."
          />

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GALLERY_ITEMS.map((item, idx) => (
              <GalleryCard
                key={item.id}
                item={item}
                onClick={() => openLightbox(idx)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Verified Guest Voices */}
      <section className="border-t border-[var(--border-color)] bg-[var(--bg-main)] py-14 lg:py-16 transition-colors duration-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Verified Guest Voices"
            title={`Rated ${reviewStats.averageRating} / 5.0 by Our Guests`}
            action={
              <Link
                to="/reviews"
                className="text-[14px] font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Read All Reviews →
              </Link>
            }
          />

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((rev) => (
              <div key={rev._id} className="luxury-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-1 text-[var(--accent-primary)]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <h3 className="type-card-heading mt-2.5 text-[var(--text-primary)]">{rev.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    "{rev.comment}"
                  </p>
                </div>
                <div className="mt-4 border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {rev.guestId?.firstName} {rev.guestId?.lastName}
                  </span>
                  {rev.categoryId?.name ? ` • ${rev.categoryId.name}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Contact & Concierge (#contact) */}
      <section
        id="contact"
        className="section-anchor border-t border-[var(--border-color)] bg-[var(--bg-secondary)] py-14 lg:py-16 transition-colors duration-300"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Concierge & Reservations"
            title={`Contact ${hotelConfig.hotelName}`}
            subtitle="Reach our front desk and private concierge team for group bookings, airport transfers, or tailored stay inquiries."
          />

          <div className="mt-8 grid gap-8 lg:grid-cols-5">
            {/* Contact Details Card */}
            <div className="luxury-card space-y-6 p-7 lg:col-span-2">
              <div>
                <h3 className="type-card-heading text-[var(--text-primary)]">{hotelConfig.hotelName}</h3>
                <p className="mt-1 font-serif italic text-sm text-[var(--accent-primary)]">
                  {BRAND_CONFIG.tagline}
                </p>
              </div>

              <ul className="space-y-4 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                  <span>{hotelConfig.address}</span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                  <a href={`tel:${hotelConfig.phone}`} className="hover:text-[var(--text-primary)]">
                    {hotelConfig.phone}
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                  <a href={`mailto:${hotelConfig.contactEmail}`} className="hover:text-[var(--text-primary)]">
                    {hotelConfig.contactEmail}
                  </a>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                  <span>
                    {BRAND_CONFIG.receptionHours} · Check-in {hotelConfig.checkInTime} / Check-out {hotelConfig.checkOutTime}
                  </span>
                </li>
              </ul>

              <div className="border-t border-[var(--border-color)] pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Connect With Us
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to="/rooms" className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]">
                    <Globe className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Online Booking
                  </Link>
                  <Link to="/reviews" className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]">
                    <Star className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Guest Reviews
                  </Link>
                </div>
              </div>
            </div>

            {/* Inquiry Form */}
            <form
              onSubmit={handleContactSubmit}
              noValidate
              className="luxury-card space-y-4 p-7 lg:col-span-3"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  label="Full Name"
                  required
                  placeholder="Your full name"
                  value={contact.name}
                  error={contactErrors.name}
                  onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                />
                <FormInput
                  label="Email Address"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={contact.email}
                  error={contactErrors.email}
                  onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  label="Phone (Optional)"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={contact.phone}
                  onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                />
                <FormInput
                  label="Subject"
                  required
                  placeholder="Reservation or concierge inquiry"
                  value={contact.subject}
                  error={contactErrors.subject}
                  onChange={(e) => setContact((c) => ({ ...c, subject: e.target.value }))}
                />
              </div>

              <FormInput
                as="textarea"
                label="Message"
                rows={4}
                required
                placeholder="How may our concierge team assist you?"
                value={contact.message}
                error={contactErrors.message}
                onChange={(e) => setContact((c) => ({ ...c, message: e.target.value }))}
              />

              <div className="flex justify-end pt-1">
                <PrimaryButton type="submit" size="lg" loading={sendingContact}>
                  Send Concierge Inquiry
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Fullscreen Gallery Lightbox */}
      {activeGalleryItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101114]/92 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activeGalleryItem.title}
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close gallery lightbox"
            className="absolute right-4 top-4 rounded-lg border border-white/20 bg-black/40 p-2.5 text-white transition hover:border-[#D4AF72] hover:text-[#D4AF72]"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); prevLightbox(); }}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/40 p-3 text-white transition hover:border-[#D4AF72] hover:text-[#D4AF72] sm:left-6"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <div
            className="relative max-h-[85vh] max-w-5xl overflow-hidden rounded-xl border border-[#30343D] bg-[#181A20] shadow-luxury-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeGalleryItem.src}
              alt={activeGalleryItem.alt}
              className="max-h-[72vh] w-full object-contain bg-[#101114]"
            />
            <div className="flex items-center justify-between gap-4 border-t border-[#30343D] px-5 py-3.5 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF72]">
                  {activeGalleryItem.category}
                </p>
                <p className="font-serif text-lg font-semibold text-[#F5F5F5]">
                  {activeGalleryItem.title}
                </p>
              </div>
              <span className="text-xs font-medium text-[#A8AFBC]">
                {lightboxIndex + 1} / {GALLERY_ITEMS.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); nextLightbox(); }}
            aria-label="Next image"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/40 p-3 text-white transition hover:border-[#D4AF72] hover:text-[#D4AF72] sm:right-6"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </div>
  );
}
