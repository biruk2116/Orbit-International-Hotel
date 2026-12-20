import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Star,
  UtensilsCrossed,
  ShieldCheck,
  Wifi,
  Car,
  Waves,
  CheckCircle2,
} from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import HeroCarousel from '../../components/home/HeroCarousel';
import { BRAND_CONFIG, HERO_SLIDES, HOTEL_GALLERY_IMAGES } from '../../config/media';
import { useSocket } from '../../context/SocketContext';

export default function HomePage() {
  const { addToast } = useSocket();
  const [categories, setCategories] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ averageRating: 4.9, totalReviews: 0 });
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [sendingContact, setSendingContact] = useState(false);

  useEffect(() => {
    api.get('/room-categories?activeOnly=true').then((res) => {
      setCategories(res.data?.data?.categories || []);
    }).catch(() => {});
    api.get('/reviews?limit=3').then((res) => {
      setReviews(res.data?.data || []);
      if (res.data?.stats) setReviewStats(res.data.stats);
    }).catch(() => {});
  }, []);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSendingContact(true);
    try {
      await api.post('/contact', contact);
      addToast({ title: 'Inquiry Sent', message: 'Our concierge team will reply shortly.', type: 'success' });
      setContact({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      addToast({ title: 'Unable to send', message: err.message, type: 'error' });
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <div>
      {/* Full-Width Cinematic Hero Carousel — strictly 2 clean lines of text */}
      <HeroCarousel slides={HERO_SLIDES} intervalMs={5000}>
        <div className="max-w-2xl">
          <h1 className="animate-hero-enter font-serif text-4xl font-semibold leading-tight tracking-tight text-ivory-50 drop-shadow-sm sm:text-5xl lg:text-6xl">
            {BRAND_CONFIG.name}
            <span className="mt-1 block font-serif text-2xl font-normal italic text-gold-300 sm:text-3xl lg:text-4xl">
              {BRAND_CONFIG.tagline}
            </span>
          </h1>
        </div>
      </HeroCarousel>

      {/* Signature Accommodations Showcase */}
      <section id="section-rooms" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory-300 pb-6 dark:border-navy-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
              Accommodations
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy-900 dark:text-ivory-100 sm:text-4xl">
              Signature Rooms & Suites
            </h2>
          </div>
          <Link
            to="/rooms"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-600 transition hover:text-gold-700 dark:text-gold-400"
          >
            Browse All Rooms <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/rooms?category=${cat.slug}`}
              className="group overflow-hidden rounded-xl border border-ivory-300 bg-white transition duration-300 hover:-translate-y-0.5 hover:border-gold-500/60 dark:border-navy-800 dark:bg-navy-900"
            >
              <div className="relative h-60 overflow-hidden">
                <img
                  src={cat.images?.[0] || HOTEL_GALLERY_IMAGES.deluxeRoom}
                  alt={cat.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute right-3 top-3 rounded-md bg-navy-950/85 px-3 py-1 text-xs font-semibold text-gold-300 backdrop-blur-sm">
                  From ${cat.basePricePerNight}/night
                </div>
              </div>
              <div className="p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-2xl font-semibold text-navy-900 dark:text-ivory-100">
                    {cat.name}
                  </h3>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {cat.sizeSqm} m²
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {cat.tagline || cat.description}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-ivory-200 pt-3.5 text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
                  <span>{cat.bedType} • Up to {cat.maxAdults} guests</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {cat.availableRooms} available
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dining & Hospitality Feature (showcasing user's real hotel dining room) */}
      <section id="section-dining" className="border-y border-ivory-300 bg-ivory-200/50 py-20 dark:border-navy-800 dark:bg-navy-900/40">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="overflow-hidden rounded-xl border border-ivory-300 bg-white dark:border-navy-700 dark:bg-navy-900">
            <img
              src={HOTEL_GALLERY_IMAGES.diningHall}
              alt={`${BRAND_CONFIG.name} Sunlit Dining Room`}
              className="h-80 w-full object-cover sm:h-[420px]"
            />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
              Culinary & Wellness
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-navy-900 dark:text-ivory-100 sm:text-4xl">
              Signature Dining & 24-Hour Room Service
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Begin your morning in our sunlit dining hall or enjoy curated seasonal dishes delivered seamlessly to your suite folio at any hour.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-4">
              {[
                { icon: UtensilsCrossed, title: 'Orbit Dining Room', desc: 'Breakfast through midnight service' },
                { icon: Waves, title: 'Wellness & Spa', desc: 'Restorative thermal treatments' },
                { icon: Car, title: 'Chauffeur Service', desc: 'Private airport transfers on demand' },
                { icon: Wifi, title: 'High-Speed Fiber', desc: 'Seamless connectivity throughout' },
              ].map((feat) => (
                <div key={feat.title} className="rounded-lg border border-ivory-300 bg-white p-4 dark:border-navy-700 dark:bg-navy-900">
                  <feat.icon className="h-5 w-5 text-gold-500" />
                  <p className="mt-2.5 text-sm font-semibold text-navy-900 dark:text-ivory-100">{feat.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{feat.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-7 flex gap-3">
              <Link to="/dining">
                <Button variant="primary">Explore Menu</Button>
              </Link>
              <Link to="/amenities">
                <Button variant="secondary">View Amenities</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Guest Testimonials */}
      <section id="section-reviews" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory-300 pb-6 dark:border-navy-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
              Verified Guest Voices
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-navy-900 dark:text-ivory-100 sm:text-4xl">
              Rated {reviewStats.averageRating} / 5.0 by Our Guests
            </h2>
          </div>
          <Link to="/reviews" className="text-sm font-semibold text-gold-600 hover:underline dark:text-gold-400">
            Read All Reviews →
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {reviews.map((rev) => (
            <div key={rev._id} className="luxury-card p-6">
              <div className="flex items-center gap-1 text-gold-500">
                {Array.from({ length: rev.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-gold-500" />
                ))}
              </div>
              <h4 className="mt-3 font-serif text-xl font-semibold text-navy-900 dark:text-ivory-100">
                {rev.title}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                "{rev.comment}"
              </p>
              <div className="mt-4 border-t border-ivory-200 pt-3 text-xs text-slate-500 dark:border-navy-800">
                <span className="font-semibold text-navy-900 dark:text-ivory-100">
                  {rev.guestId?.firstName} {rev.guestId?.lastName}
                </span>
                {rev.categoryId?.name ? ` • ${rev.categoryId.name}` : ''}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Concierge Inquiry */}
      <section className="border-t border-ivory-300 bg-charcoal-900 py-20 text-white dark:border-navy-800">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              Personal Concierge
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
              Planning a Private Stay or Event?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Reach the {BRAND_CONFIG.name} concierge desk directly for suite arrangements, executive delegations, airport transfers, or private dining bookings.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-gold-400" /> Instant room availability & transparent rates
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-gold-400" /> Dedicated 24/7 front desk & concierge hospitality
              </li>
            </ul>
          </div>
          <form onSubmit={handleContactSubmit} className="space-y-4 rounded-xl border border-white/10 bg-navy-950/70 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                required
                placeholder="Your Full Name"
                value={contact.name}
                onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-gold-500 focus:outline-none"
              />
              <input
                required
                type="email"
                placeholder="Email Address"
                value={contact.email}
                onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-gold-500 focus:outline-none"
              />
            </div>
            <input
              required
              placeholder="Subject (e.g. Executive Group Booking)"
              value={contact.subject}
              onChange={(e) => setContact((c) => ({ ...c, subject: e.target.value }))}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-gold-500 focus:outline-none"
            />
            <textarea
              required
              rows={3}
              placeholder="How may our concierge assist you?"
              value={contact.message}
              onChange={(e) => setContact((c) => ({ ...c, message: e.target.value }))}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-gold-500 focus:outline-none"
            />
            <Button type="submit" variant="gold" loading={sendingContact} className="w-full">
              Send Concierge Inquiry
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
