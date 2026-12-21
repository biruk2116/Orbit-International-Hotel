import { Link } from 'react-router-dom';
import { Users, Maximize2, Check } from 'lucide-react';
import { HOTEL_GALLERY_IMAGES } from '../../config/media';
import { PrimaryButton, SecondaryButton } from '../common/Button';

export default function RoomCard({ category, sampleRoomId = null }) {
  const detailPath = sampleRoomId ? `/rooms/${sampleRoomId}` : `/rooms?category=${category.slug}`;
  const bookPath = sampleRoomId ? `/rooms/${sampleRoomId}` : `/rooms?category=${category.slug}`;

  return (
    <article className="luxury-card group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-primary)]">
      <div className="relative h-56 overflow-hidden bg-[var(--bg-secondary)]">
        <img
          src={category.images?.[0] || HOTEL_GALLERY_IMAGES.deluxeRoom}
          alt={category.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute right-3 top-3 rounded-md bg-[#101114]/85 px-3 py-1 backdrop-blur-sm">
          <span className="font-serif text-[20px] font-semibold text-[#D4AF72] tabular-nums">
            ${category.basePricePerNight}
          </span>
          <span className="ml-1 text-[12px] text-white/80">/ night</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="type-room-title text-[var(--text-primary)]">{category.name}</h3>
          <span className="shrink-0 text-[12px] font-medium text-[var(--text-secondary)]">
            {category.sizeSqm} m²
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-[var(--text-secondary)]">
          {category.description || category.tagline}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-4 text-[13px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Up to {category.maxAdults} Adults{category.maxChildren ? `, ${category.maxChildren} Kids` : ''}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            {category.bedType}
          </span>
        </div>

        {category.amenities?.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {category.amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[13px] text-[var(--text-secondary)]"
              >
                <Check className="h-3 w-3 text-[var(--accent-primary)]" />
                {amenity}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center gap-2.5 border-t border-[var(--border-color)] pt-4 mt-4">
          <Link to={detailPath} className="flex-1">
            <SecondaryButton size="sm" className="w-full text-[14px]">
              View Details
            </SecondaryButton>
          </Link>
          <Link to={bookPath} className="flex-1">
            <PrimaryButton size="sm" className="w-full text-[14px]">
              Book Now
            </PrimaryButton>
          </Link>
        </div>
      </div>
    </article>
  );
}
