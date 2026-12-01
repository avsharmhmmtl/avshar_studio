import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { pickLocalized, SiteLanguage, UI_COPY } from '../data/i18n';
import { BusinessCardItem } from '../types/portfolio';
import { SafeImage } from './SafeImage';

interface BusinessCardLightboxProps {
  card: BusinessCardItem | null;
  lang: SiteLanguage;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasMultiple: boolean;
}

export function BusinessCardLightbox({
  card,
  lang,
  onClose,
  onPrev,
  onNext,
  hasMultiple,
}: BusinessCardLightboxProps) {
  useEffect(() => {
    if (!card) return;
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
  }, [card, onClose, onPrev, onNext, hasMultiple]);

  if (!card) return null;

  const t = UI_COPY[lang];
  const title = pickLocalized(lang, card.title, card.titleEn);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title || t.cardsKicker}
    >
      <div
        className="site-theme-root bg-[var(--site-bg)] text-[var(--site-text)] border border-[var(--site-border)] rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-3.5 bg-[var(--site-bg)]/95 backdrop-blur border-b border-[var(--site-border)] shrink-0">
          <p className="text-xs font-medium text-[var(--site-muted)] truncate">
            {title || t.cardLightboxFallback}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label={t.prevCard}
                  className="p-2 rounded-lg border border-[var(--site-border)] text-[var(--site-muted)] hover:text-[var(--site-text)] hover:bg-[var(--site-surface)] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label={t.nextCard}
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

        <div className="p-5 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 bg-[var(--site-surface)]">
          <div className="space-y-2.5">
            <p className="text-xs font-mono text-[var(--site-muted)]">{t.frontSide}</p>
            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--site-border)] bg-[var(--site-surface-alt)]">
              <SafeImage
                src={card.frontImageUrl}
                alt={title ? `${title} — ${t.frontSide}` : t.frontSide}
                fallbackTitle={t.frontSide}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-mono text-[var(--site-muted)]">{t.backSide}</p>
            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--site-border)] bg-[var(--site-surface-alt)]">
              <SafeImage
                src={card.backImageUrl}
                alt={title ? `${title} — ${t.backSide}` : t.backSide}
                fallbackTitle={t.backSide}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
