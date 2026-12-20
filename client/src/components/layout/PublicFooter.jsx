import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/media';
import BrandMark from '../common/BrandMark';

export default function PublicFooter() {
  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <BrandMark tone="light" />
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              {BRAND_CONFIG.name} — {BRAND_CONFIG.tagline}. Refined accommodations, signature dining, and attentive 24-hour concierge hospitality.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-400">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/rooms" className="hover:text-white">Suites & Rooms</Link></li>
              <li><Link to="/dining" className="hover:text-white">Restaurant & Lounge</Link></li>
              <li><Link to="/amenities" className="hover:text-white">Spa & Amenities</Link></li>
              <li><Link to="/reviews" className="hover:text-white">Guest Reviews</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-400">Guest Access</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/login" className="hover:text-white">Member & Staff Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Create Guest Account</Link></li>
              <li><Link to="/guest/bookings" className="hover:text-white">Manage My Reservations</Link></li>
              <li><Link to="/guest/requests" className="hover:text-white">Concierge Requests</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-400">Concierge Desk</h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>{BRAND_CONFIG.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold-400" />
                <span>{BRAND_CONFIG.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold-400" />
                <span>{BRAND_CONFIG.email}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-navy-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.</p>
          <p className="font-serif italic text-gold-400/80">{BRAND_CONFIG.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
