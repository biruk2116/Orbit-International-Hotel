import { Waves, Sparkles, Dumbbell, Car, Briefcase, ShieldCheck, Wine } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';

const AMENITIES = [
  {
    icon: Waves,
    title: 'Infinity Sky Pool & Cabanas',
    hours: '06:00 – 22:00',
    desc: 'Heated rooftop mineral pool overlooking the Meridian skyline with private shaded daybeds and poolside cocktail service.',
  },
  {
    icon: Sparkles,
    title: 'Meridian Thermal Spa & Hammam',
    hours: '09:00 – 21:00',
    desc: 'Signature aromatherapy rituals, marble Turkish hammam, vitality hydrotherapy pools, and private couples treatment suites.',
  },
  {
    icon: Wine,
    title: 'The Orbit Club Lounge',
    hours: '24 Hours (Keycard)',
    desc: 'Complimentary artisan breakfast, afternoon high tea, and evening champagne canapés for Executive & Suite guests.',
  },
  {
    icon: Dumbbell,
    title: 'Performance Fitness Pavilion',
    hours: '24 Hours',
    desc: 'Technogym Artis equipment, Peloton studio, private personal training, and chilled eucalyptus towel service.',
  },
  {
    icon: Car,
    title: 'Bespoke Chauffeur & Valet',
    hours: '24 Hours',
    desc: 'Fleet of electric Mercedes-Benz EQS sedans for private airport transfers, city excursions, and diplomatic escorts.',
  },
  {
    icon: Briefcase,
    title: 'Executive Boardrooms & Ballroom',
    hours: 'By Reservation',
    desc: 'Soundproofed boardrooms with 4K conferencing alongside our pillarless Grand Meridian Ballroom for galas up to 400 guests.',
  },
];

export default function AmenitiesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400">
          Curated Experiences
        </p>
        <h1 className="mt-2 text-3xl font-bold text-navy-900 dark:text-ivory-100 sm:text-4xl">
          Hotel Amenities & Wellness
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Every facility at Orbit International Hotel is orchestrated around tranquility, effortless productivity, and restorative wellbeing.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {AMENITIES.map((a) => (
          <div key={a.title} className="luxury-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-gold-400 dark:bg-navy-800">
                <a.icon className="h-5 w-5" />
              </div>
              <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-primary)]">
                {a.hours}
              </span>
            </div>
            <h3 className="mt-4 text-lg font-bold text-navy-900 dark:text-ivory-100">{a.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{a.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-2xl bg-navy-900 p-8 text-white sm:flex-row">
        <div className="flex items-start gap-4">
          <ShieldCheck className="mt-1 h-8 w-8 shrink-0 text-gold-400" />
          <div>
            <h3 className="text-xl font-bold">Need Spa Booking or Airport Chauffeur?</h3>
            <p className="mt-1 text-sm text-slate-300">
              Signed-in guests can submit instant concierge service requests directly from their Guest Suite dashboard.
            </p>
          </div>
        </div>
        <Link to="/guest/requests" className="shrink-0">
          <Button variant="gold" size="lg">Request Concierge Service</Button>
        </Link>
      </div>
    </div>
  );
}
