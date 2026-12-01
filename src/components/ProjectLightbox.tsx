import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { pickLocalized, pickLocalizedList, SiteLanguage, UI_COPY } from '../data/i18n';
import { getContrastTextForHex } from '../data/themes';
import { ProjectItem } from '../types/portfolio';
import { SafeImage } from './SafeImage';

interface ProjectLightboxProps {
  project: ProjectItem | null;
  lang: SiteLanguage;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasMultiple: boolean;
  accentColor: string;
}

export function ProjectLightbox({
  project,
  lang,
  onClose,
  onPrev,
  onNext,
  hasMultiple,
  accentColor,
}: ProjectLightboxProps) {
  useEffect(() => {
    if (!project) return;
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
  }, [project, onClose, onPrev, onNext, hasMultiple]);

  if (!project) return null;

  const t = UI_COPY[lang];
  const title = pickLocalized(lang, project.title, project.titleEn);
  const category = pickLocalized(lang, project.category, project.categoryEn);
  const role = pickLocalized(lang, project.role, project.roleEn);
  const summary = pickLocalized(lang, project.summary, project.summaryEn);
  const description = pickLocalized(lang, project.description, project.descriptionEn);
  const deliverables = pickLocalizedList(lang, project.deliverables, project.deliverablesEn);
  const accentContrast = getContrastTextForHex(accentColor);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="site-theme-root bg-[var(--site-bg)] text-[var(--site-text)] border border-[var(--site-border)] rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[var(--site-bg)]/95 backdrop-blur border-b border-[var(--site-border)]">
          <div className="flex items-center gap-2 text-xs text-[var(--site-muted)] font-mono tabular-nums truncate">
            <span>{category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.client}</span>
            <span aria-hidden="true">·</span>
            <span>{project.year}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label={t.prevProject}
                  className="p-2 rounded-lg border border-[var(--site-border)] text-[var(--site-muted)] hover:text-[var(--site-text)] hover:bg-[var(--site-surface)] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label={t.nextProject}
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

        <div className="p-6 md:p-10 space-y-8">
          <div className="overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface-alt)] aspect-[16/10]">
            <SafeImage
              src={project.imageUrl}
              alt={title}
              fallbackTitle={title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              <h2 className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] text-balance">
                {title}
              </h2>
              <p className="text-base text-[var(--site-muted)] leading-relaxed">{summary}</p>
              <div className="pt-2 border-t border-[var(--site-border)]">
                <p className="text-sm md:text-[15px] text-[var(--site-text)]/90 leading-relaxed whitespace-pre-line">
                  {description}
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-6 bg-[var(--site-surface)] border border-[var(--site-border)] rounded-xl p-6">
              <div>
                <p className="text-xs text-[var(--site-subtle)] mb-1">{t.clientLabel}</p>
                <p className="text-sm font-medium text-[var(--site-text)]">{project.client}</p>
              </div>
              <div className="border-t border-[var(--site-border)] pt-4">
                <p className="text-xs text-[var(--site-subtle)] mb-1">{t.roleLabel}</p>
                <p className="text-sm font-medium text-[var(--site-text)]">{role}</p>
              </div>
              <div className="border-t border-[var(--site-border)] pt-4">
                <p className="text-xs text-[var(--site-subtle)] mb-1">{t.yearLabel}</p>
                <p className="text-sm font-mono tabular-nums font-medium text-[var(--site-text)]">
                  {project.year}
                </p>
              </div>
              {deliverables.length > 0 && (
                <div className="border-t border-[var(--site-border)] pt-4">
                  <p className="text-xs text-[var(--site-subtle)] mb-2">{t.deliverablesLabel}</p>
                  <p className="text-sm text-[var(--site-muted)] leading-relaxed">
                    {deliverables.join(' · ')}
                  </p>
                </div>
              )}
              {project.liveUrl && (
                <div className="border-t border-[var(--site-border)] pt-4">
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundColor: accentColor, color: accentContrast }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
                  >
                    <span>{t.viewLiveProject}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
