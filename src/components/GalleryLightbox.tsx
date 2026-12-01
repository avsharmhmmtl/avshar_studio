import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { pickLocalized, SiteLanguage, UI_COPY } from '../data/i18n';
import { GalleryPhoto } from '../types/portfolio';
import { SafeImage } from './SafeImage';

interface GalleryLightboxProps {
  photo: GalleryPhoto | null;
  lang: SiteLanguage;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasMultiple: boolean;
}

export function GalleryLightbox({
  photo,
  lang,
  onClose,
  onPrev,
  onNext,
  hasMultiple,
}: GalleryLightboxProps) {
  useEffect(() => {
    if (!photo) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (hasMultiple && e.key === 'ArrowLeft') onPrev();
      if (hasMultiple && e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [photo, onClose, onPrev, onNext, hasMultiple]);

  if (!photo) return null;

  const t = UI_COPY[lang];
  const title = pickLocalized(lang, photo.title, photo.titleEn);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title || t.galleryPhotoFallback}
    >
      <div
        className="site-theme-root bg-[var(--site-bg)] text-[var(--site-text)] border border-[var(--site-border)] rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[var(--site-border)] shrink-0">
          <p className="text-xs font-medium text-[var(--site-muted)] truncate">
            {title || t.galleryDefaultTitle}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label={t.prevPhoto}
                  className="p-2 rounded-lg border border-[var(--site-border)] text-[var(--site-muted)] hover:text-[var(--site-text)] hover:bg-[var(--site-surface)] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label={t.nextPhoto}
                  className="p-2 rounded-lg border border-[var(--site-border)] text-[var(--site-muted)] hover:text-[var(--site-text)] hover:bg-[var(--site-surface)] transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[var(--site-border)] text-[var(--site-muted)] hover:text-[var(--site-text)] hover:bg-[var(--site-surface)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>{t.close}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-6 flex items-center justify-center bg-[var(--site-surface)]">
          <SafeImage
            src={photo.imageUrl}
            alt={title || t.galleryPhotoFallback}
            fallbackTitle={title || t.galleryPhotoFallback}
            className="max-h-[72vh] w-auto max-w-full rounded-xl object-contain"
          />
        </div>
      </div>
    </div>
  );
}
