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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
          Curated Experiences
        </p>
        <h1 className="type-section-heading mt-1.5 text-[var(--text-primary)]">
          Hotel Amenities &amp; Wellness
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
          Every facility at Orbit International Hotel is orchestrated around tranquility, effortless productivity, and restorative wellbeing.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {AMENITIES.map((a) => (
          <div key={a.title} className="luxury-card p-5 transition hover:border-[var(--accent-primary)]/50">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--accent-primary)]">
                <a.icon className="h-5 w-5" />
              </div>
              <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-primary)]">
                {a.hours}
              </span>
            </div>
            <h3 className="mt-3.5 text-[16px] font-semibold text-[var(--text-primary)]">{a.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{a.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-col items-center justify-between gap-5 rounded-2xl border border-[#30343D] bg-[#141720] p-6 text-white sm:flex-row sm:p-7">
        <div className="flex items-start gap-4">
          <ShieldCheck className="mt-0.5 h-7 w-7 shrink-0 text-[#D4AF72]" />
          <div>
            <h3 className="text-lg font-semibold text-[#F5F5F5]">Need Spa Booking or Airport Chauffeur?</h3>
            <p className="mt-1 text-sm text-[#A8AFBC]">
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
