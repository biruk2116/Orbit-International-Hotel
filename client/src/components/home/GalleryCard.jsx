import { Expand } from 'lucide-react';

export default function GalleryCard({ item, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open gallery image: ${item.title}`}
      className="group relative overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-left transition-all duration-300 hover:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
    >
      <div className="aspect-[4/3] w-full overflow-hidden">
        <img
          src={item.src}
          alt={item.alt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#101114]/80 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        <div className="flex justify-end">
          <span className="rounded-lg bg-[#101114]/70 p-2 text-[#D4AF72] backdrop-blur-sm">
            <Expand className="h-4 w-4" />
          </span>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF72]">
            {item.category}
          </p>
          <p className="mt-0.5 font-serif text-lg font-semibold text-white">
            {item.title}
          </p>
        </div>
      </div>
    </button>
  );
}
