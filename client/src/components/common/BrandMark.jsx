import { BRAND_CONFIG } from '../../config/media';

export default function BrandMark({
  tone = 'auto', // 'light' (for dark bg/hero) | 'dark' (for light bg) | 'auto'
  variant = 'horizontal', // 'horizontal' | 'stacked'
  size = 'md', // 'sm' | 'md' | 'lg'
}) {
  if (variant === 'stacked') {
    return (
      <div className="inline-flex flex-col items-center text-center">
        <img
          src={tone === 'light' ? BRAND_CONFIG.logos.light : BRAND_CONFIG.logos.original}
          alt={`${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`}
          className={size === 'lg' ? 'h-24 w-auto object-contain' : 'h-16 w-auto object-contain'}
        />
      </div>
    );
  }

  const isLight = tone === 'light';
  const imgSrc = isLight ? BRAND_CONFIG.logos.emblemLight : BRAND_CONFIG.logos.emblem;

  return (
    <div className="inline-flex items-center gap-3">
      {tone === 'auto' ? (
        <>
          <img
            src={BRAND_CONFIG.logos.emblem}
            alt={BRAND_CONFIG.name}
            className={`${size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'} object-contain dark:hidden`}
          />
          <img
            src={BRAND_CONFIG.logos.emblemLight}
            alt={BRAND_CONFIG.name}
            className={`hidden ${size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'} object-contain dark:block`}
          />
        </>
      ) : (
        <img
          src={imgSrc}
          alt={BRAND_CONFIG.name}
          className={`${size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'} object-contain`}
        />
      )}

      <div className="leading-none">
        <div className="flex items-baseline gap-1.5">
          <span
            className={`font-serif ${
              size === 'sm' ? 'text-xl' : 'text-2xl'
            } font-semibold tracking-wide text-gold-500 dark:text-gold-300`}
          >
            {BRAND_CONFIG.shortName}
          </span>
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.22em] ${
              isLight
                ? 'text-ivory-100/90'
                : 'text-navy-900 dark:text-ivory-200'
            }`}
          >
            International Hotel
          </span>
        </div>
        <p
          className={`mt-0.5 font-serif text-[11px] italic tracking-wider ${
            isLight
              ? 'text-gold-300'
              : 'text-gold-600 dark:text-gold-400'
          }`}
        >
          {BRAND_CONFIG.tagline}
        </p>
      </div>
    </div>
  );
}
