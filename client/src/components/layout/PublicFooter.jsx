import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/media';
import { useHotelConfig } from '../../context/HotelConfigContext';
import BrandMark from '../common/BrandMark';

export default function PublicFooter() {
  const hotelConfig = useHotelConfig();
  return (
    <footer className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] transition-colors duration-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <BrandMark />
            <p className="mt-4 text-[13px] leading-relaxed text-[var(--text-secondary)] sm:text-[14px]">
              {hotelConfig.description || `${hotelConfig.hotelName} — ${BRAND_CONFIG.tagline}. Refined accommodations, signature dining, and attentive 24-hour concierge hospitality.`}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-[13px] sm:text-[14px]">
              <li><Link to="/#story" className="transition hover:text-[var(--text-primary)]">Our Story</Link></li>
              <li><Link to="/#rooms" className="transition hover:text-[var(--text-primary)]">Rooms & Suites</Link></li>
              <li><Link to="/#menu" className="transition hover:text-[var(--text-primary)]">Dining</Link></li>
              <li><Link to="/#gallery" className="transition hover:text-[var(--text-primary)]">Gallery</Link></li>
              <li><Link to="/#contact" className="transition hover:text-[var(--text-primary)]">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
              Guest Services
            </h4>
            <ul className="mt-4 space-y-2.5 text-[13px] sm:text-[14px]">
              <li><Link to="/rooms" className="transition hover:text-[var(--text-primary)]">Book a Stay</Link></li>
              <li><Link to="/dining" className="transition hover:text-[var(--text-primary)]">Full Culinary Menu</Link></li>
              <li><Link to="/reviews" className="transition hover:text-[var(--text-primary)]">Guest Reviews</Link></li>
              <li><Link to="/login" className="transition hover:text-[var(--text-primary)]">Member & Staff Sign In</Link></li>
              <li><Link to="/register" className="transition hover:text-[var(--text-primary)]">Create Guest Account</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
              Concierge Desk
            </h4>
            <ul className="mt-4 space-y-3 text-[13px] sm:text-[14px]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <span>{hotelConfig.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <span>{hotelConfig.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <span>{hotelConfig.contactEmail}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border-color)] pt-6 text-[13px] sm:flex-row sm:text-[14px]">
          <p>© {new Date().getFullYear()} {hotelConfig.hotelName}. All rights reserved.</p>
          <p className="font-serif italic text-[var(--accent-primary)]">{BRAND_CONFIG.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
