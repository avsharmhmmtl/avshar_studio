import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowUpRight, Check, Send } from 'lucide-react';
import { AboutPortrait } from './components/AboutPortrait';
import { AdminStudioModal } from './components/AdminStudioModal';
import { BusinessCardLightbox } from './components/BusinessCardLightbox';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GalleryLightbox } from './components/GalleryLightbox';
import { ProjectLightbox } from './components/ProjectLightbox';
import { SafeImage } from './components/SafeImage';
import {
  DEFAULT_EXPERIENCES,
  DEFAULT_PORTFOLIO_SITE,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
} from './data/defaultPortfolio';
import { pickLocalized, SiteLanguage, UI_COPY } from './data/i18n';
import { getContrastTextForHex, getFontPreset } from './data/themes';
import { auth } from './firebase';
import {
  checkIsAdminUser,
  isQuotaExceededError,
  seedInitialPortfolioIfEmpty,
  submitContactMessage,
  subscribeBusinessCards,
  subscribeExperiences,
  subscribeGallery,
  subscribeMessages,
  subscribePortfolioSite,
  subscribeProjects,
  subscribeServices,
} from './services/portfolioService';
import {
  BLUEPRINT_LIMITS,
  BusinessCardItem,
  ContactMessageItem,
  ExperienceItem,
  GalleryPhoto,
  PortfolioSite,
  ProjectItem,
  ServiceItem,
} from './types/portfolio';

const THEME_CACHE_KEY = 'portfolio_theme_cache_v1';
const LANG_STORAGE_KEY = 'portfolio_lang_v1';
const ALL_CATEGORY_KEY = '__all__';

interface CachedTheme {
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
  fontFamily?: string;
  brandName?: string;
}

function readCachedTheme(): CachedTheme {
  try {
    const raw = window.localStorage.getItem(THEME_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as CachedTheme;
  } catch {
    return {};
  }
}

function writeCachedTheme(site: PortfolioSite) {
  try {
    window.localStorage.setItem(
      THEME_CACHE_KEY,
      JSON.stringify({
        bgColor: site.bgColor,
        textColor: site.textColor,
        accentColor: site.accentColor,
        fontFamily: site.fontFamily,
        brandName: site.brandName,
      })
    );
  } catch {
    // Ignore storage unavailability
  }
}

function PortfolioWorkspace() {
  const cachedTheme = useMemo(() => readCachedTheme(), []);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [site, setSite] = useState<PortfolioSite>(() => ({
    ...DEFAULT_PORTFOLIO_SITE,
    ...cachedTheme,
  }));
  const [hasRemoteSite, setHasRemoteSite] = useState(false);
  const hasRemoteSiteRef = useRef(false);
  const [siteLoaded, setSiteLoaded] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [experiencesLoaded, setExperiencesLoaded] = useState(false);
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [galleryLoaded, setGalleryLoaded] = useState(false);
  const [businessCards, setBusinessCards] = useState<BusinessCardItem[]>([]);
  const [cardsLoaded, setCardsLoaded] = useState(false);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);

  const [lang, setLang] = useState<SiteLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'tr';
    } catch {
      return 'tr';
    }
  });
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORY_KEY);
  const [lightboxProject, setLightboxProject] = useState<ProjectItem | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [lightboxCard, setLightboxCard] = useState<BusinessCardItem | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);

  const t = UI_COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage unavailability
    }
  }, [lang]);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    senderName: '',
    senderEmail: '',
    subject: '',
    message: '',
  });
  const [contactBusy, setContactBusy] = useState(false);
  const [contactStatus, setContactStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const seedingAttemptedRef = useRef(false);

  // 1. Auth listener (refresh token before enabling admin listeners/writes)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser) {
        try {
          await nextUser.getIdToken(true);
        } catch {
          try {
            await nextUser.getIdToken();
          } catch {
            // Ignore token fetch errors; checkIsAdminUser will evaluate current state
          }
        }
        const adminOk = await checkIsAdminUser(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setUser(nextUser);
        setIsAdmin(adminOk);
      } else {
        seedingAttemptedRef.current = false;
        setUser(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Open admin studio via #yonetim, ?admin, or Ctrl+Shift+E
  useEffect(() => {
    const checkRouteTrigger = () => {
      const params = new URLSearchParams(window.location.search);
      if (window.location.hash === '#yonetim' || params.has('admin')) {
        setStudioOpen(true);
      }
    };
    checkRouteTrigger();

    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setStudioOpen((prev) => !prev);
      }
    };

    window.addEventListener('hashchange', checkRouteTrigger);
    window.addEventListener('keydown', handleShortcut);
    return () => {
      window.removeEventListener('hashchange', checkRouteTrigger);
      window.removeEventListener('keydown', handleShortcut);
    };
  }, []);

  // 2. Seed Firestore automatically on first admin sign-in if empty
  useEffect(() => {
    if (
      authReady &&
      isAdmin &&
      siteLoaded &&
      !hasRemoteSite &&
      !seedingAttemptedRef.current
    ) {
      seedingAttemptedRef.current = true;
      seedInitialPortfolioIfEmpty().catch((err) => {
        seedingAttemptedRef.current = false;
        console.error('Başlangıç verileri yüklenemedi:', err);
      });
    }
  }, [authReady, isAdmin, siteLoaded, hasRemoteSite]);

  // 3. Public + role-aware Firestore real-time subscriptions
  useEffect(() => {
    const unsubSite = subscribePortfolioSite(
      (remoteSite, exists) => {
        hasRemoteSiteRef.current = exists;
        setHasRemoteSite(exists);
        setSiteLoaded(true);
        setQuotaExceeded(false);
        if (exists && remoteSite) {
          const merged = { ...DEFAULT_PORTFOLIO_SITE, ...remoteSite };
          setSite(merged);
          writeCachedTheme(merged);
        } else {
          setSite(DEFAULT_PORTFOLIO_SITE);
        }
      },
      (err) => {
        // Prevent unintended seeding on read failures and unblock UI with fallback/cached theme
        seedingAttemptedRef.current = true;
        setSiteLoaded(true);
        if (isQuotaExceededError(err)) {
          setQuotaExceeded(true);
        }
      }
    );
    return () => unsubSite();
  }, []);

  useEffect(() => {
    if (!authReady) return;

    const unsubProjects = subscribeProjects(
      isAdmin,
      (items, hasDocs) => {
        if (hasDocs || hasRemoteSiteRef.current) {
          setProjects(items);
        } else {
          setProjects(DEFAULT_PROJECTS);
        }
        setProjectsLoaded(true);
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          setQuotaExceeded(true);
        }
        setProjects((prev) => (prev.length > 0 ? prev : DEFAULT_PROJECTS));
        setProjectsLoaded(true);
      }
    );

    const unsubServices = subscribeServices(
      isAdmin,
      (items, hasDocs) => {
        if (hasDocs || hasRemoteSiteRef.current) {
          setServices(items);
        } else {
          setServices(DEFAULT_SERVICES);
        }
        setServicesLoaded(true);
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          setQuotaExceeded(true);
        }
        setServices((prev) => (prev.length > 0 ? prev : DEFAULT_SERVICES));
        setServicesLoaded(true);
      }
    );

    const unsubExperiences = subscribeExperiences(
      isAdmin,
      (items, hasDocs) => {
        if (hasDocs || hasRemoteSiteRef.current) {
          setExperiences(items);
        } else {
          setExperiences(DEFAULT_EXPERIENCES);
        }
        setExperiencesLoaded(true);
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          setQuotaExceeded(true);
        }
        setExperiences((prev) => (prev.length > 0 ? prev : DEFAULT_EXPERIENCES));
        setExperiencesLoaded(true);
      }
    );

    const unsubGallery = subscribeGallery(
      isAdmin,
      (items) => {
        setGallery(items);
        setGalleryLoaded(true);
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          setQuotaExceeded(true);
        }
        setGalleryLoaded(true);
      }
    );

    const unsubCards = subscribeBusinessCards(
      isAdmin,
      (items) => {
        setBusinessCards(items);
        setCardsLoaded(true);
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          setQuotaExceeded(true);
        }
        setCardsLoaded(true);
      }
    );

    return () => {
      unsubProjects();
      unsubServices();
      unsubExperiences();
      unsubGallery();
      unsubCards();
    };
  }, [authReady, isAdmin]);

  // 4. Messages subscription strictly for verified admin
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setMessages([]);
      return;
    }
    const unsubMessages = subscribeMessages(
      (items) => {
        setMessages(items);
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          setQuotaExceeded(true);
        }
      }
    );
    return () => unsubMessages();
  }, [authReady, isAdmin]);

  const safeBrandName =
    cachedTheme.brandName && cachedTheme.brandName !== DEFAULT_PORTFOLIO_SITE.brandName
      ? cachedTheme.brandName
      : 'Avshar Design';

  // Keep page title synchronized only after live Firestore data is loaded
  useEffect(() => {
    if (!siteLoaded) return;
    if (quotaExceeded) {
      document.title = `${safeBrandName} — ${t.quotaTitle}`;
      return;
    }
    const localizedRole = pickLocalized(lang, site.roleTitle, site.roleTitleEn);
    document.title = `${site.brandName} — ${localizedRole}`;
  }, [siteLoaded, quotaExceeded, safeBrandName, t.quotaTitle, site.brandName, site.roleTitle, site.roleTitleEn, lang]);

  // Synchronize dynamic theme colors and font pairing onto :root
  const accentContrast = useMemo(
    () => getContrastTextForHex(site.accentColor || DEFAULT_PORTFOLIO_SITE.accentColor),
    [site.accentColor]
  );

  useEffect(() => {
    const fontPreset = getFontPreset(site.fontFamily);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--site-bg', site.bgColor || DEFAULT_PORTFOLIO_SITE.bgColor);
    rootStyle.setProperty('--site-text', site.textColor || DEFAULT_PORTFOLIO_SITE.textColor);
    rootStyle.setProperty('--site-accent', site.accentColor || DEFAULT_PORTFOLIO_SITE.accentColor);
    rootStyle.setProperty('--site-accent-contrast', accentContrast);
    rootStyle.setProperty('--font-display', fontPreset.displayFont);
    rootStyle.setProperty('--font-sans', fontPreset.bodyFont);
  }, [site.bgColor, site.textColor, site.accentColor, site.fontFamily, accentContrast]);

  const isPortfolioReady =
    siteLoaded &&
    projectsLoaded &&
    servicesLoaded &&
    experiencesLoaded &&
    galleryLoaded &&
    cardsLoaded;

  const visibleProjects = useMemo(
    () => projects.filter((p) => p.published),
    [projects]
  );

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    visibleProjects.forEach((p) => {
      if (p.category && !map.has(p.category)) {
        map.set(p.category, pickLocalized(lang, p.category, p.categoryEn));
      }
    });
    return [
      { key: ALL_CATEGORY_KEY, label: t.allCategory },
      ...Array.from(map.entries()).map(([key, label]) => ({ key, label })),
    ];
  }, [visibleProjects, lang, t.allCategory]);

  useEffect(() => {
    if (!categories.some((c) => c.key === activeCategory)) {
      setActiveCategory(ALL_CATEGORY_KEY);
    }
  }, [categories, activeCategory]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === ALL_CATEGORY_KEY) return visibleProjects;
    return visibleProjects.filter((p) => p.category === activeCategory);
  }, [visibleProjects, activeCategory]);

  const visibleGallery = useMemo(
    () => gallery.filter((g) => g.published),
    [gallery]
  );

  const visibleBusinessCards = useMemo(
    () => businessCards.filter((c) => c.published),
    [businessCards]
  );

  const visibleServices = useMemo(
    () => services.filter((s) => s.published),
    [services]
  );

  const visibleExperiences = useMemo(
    () => experiences.filter((e) => e.published),
    [experiences]
  );

  const handleLightboxNav = (direction: -1 | 1) => {
    if (!lightboxProject || filteredProjects.length < 2) return;
    const currentIdx = filteredProjects.findIndex((p) => p.id === lightboxProject.id);
    if (currentIdx === -1) return;
    const nextIdx =
      (currentIdx + direction + filteredProjects.length) % filteredProjects.length;
    setLightboxProject(filteredProjects[nextIdx]);
  };

  const handleGalleryNav = (direction: -1 | 1) => {
    if (!lightboxPhoto || visibleGallery.length < 2) return;
    const currentIdx = visibleGallery.findIndex((g) => g.id === lightboxPhoto.id);
    if (currentIdx === -1) return;
    const nextIdx = (currentIdx + direction + visibleGallery.length) % visibleGallery.length;
    setLightboxPhoto(visibleGallery[nextIdx]);
  };

  const handleCardNav = (direction: -1 | 1) => {
    if (!lightboxCard || visibleBusinessCards.length < 2) return;
    const currentIdx = visibleBusinessCards.findIndex((c) => c.id === lightboxCard.id);
    if (currentIdx === -1) return;
    const nextIdx =
      (currentIdx + direction + visibleBusinessCards.length) % visibleBusinessCards.length;
    setLightboxCard(visibleBusinessCards[nextIdx]);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactBusy(true);
    setContactStatus(null);
    try {
      await submitContactMessage(contactForm);
      setContactForm({ senderName: '', senderEmail: '', subject: '', message: '' });
      setContactStatus({
        type: 'success',
        text: t.contactSuccess,
      });
    } catch (err) {
      setContactStatus({
        type: 'error',
        text: err instanceof Error ? err.message : t.contactErrorFallback,
      });
    } finally {
      setContactBusy(false);
    }
  };

  const socialLinks = [
    { label: 'GitHub', url: site.socialGithub },
    { label: 'LinkedIn', url: site.socialLinkedin },
    { label: 'Behance', url: site.socialBehance },
    { label: 'Instagram', url: site.socialInstagram },
  ].filter((item) => item.url && item.url.trim().length > 0);

  if (!isPortfolioReady) {
    return (
      <div className="min-h-screen flex flex-col site-theme-root">
        <header className="border-b border-[var(--site-border)]">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
            <div className="h-5 w-32 rounded bg-[var(--site-surface-alt)] animate-pulse" />
            <div className="hidden md:flex items-center gap-6">
              <div className="h-4 w-16 rounded bg-[var(--site-surface)] animate-pulse" />
              <div className="h-4 w-14 rounded bg-[var(--site-surface)] animate-pulse" />
              <div className="h-4 w-18 rounded bg-[var(--site-surface)] animate-pulse" />
              <div className="h-4 w-16 rounded bg-[var(--site-surface)] animate-pulse" />
            </div>
            <div className="h-8 w-24 rounded-lg bg-[var(--site-surface-alt)] animate-pulse" />
          </div>
        </header>
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 space-y-6 py-4">
              <div className="h-4 w-48 rounded bg-[var(--site-surface)] animate-pulse" />
              <div className="space-y-3">
                <div className="h-10 w-full rounded bg-[var(--site-surface-alt)] animate-pulse" />
                <div className="h-10 w-4/5 rounded bg-[var(--site-surface-alt)] animate-pulse" />
              </div>
              <div className="h-20 w-full max-w-xl rounded bg-[var(--site-surface)] animate-pulse" />
            </div>
            <div className="lg:col-span-5 min-h-[320px] lg:min-h-[400px] rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)] animate-pulse" />
          </div>
        </main>
      </div>
    );
  }

  if (quotaExceeded) {
    return (
      <div id="top" className="min-h-screen flex flex-col site-theme-root">
        <header className="border-b border-[var(--site-border)] text-[var(--site-text)]">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
            <span className="text-lg font-display font-bold tracking-tight text-[var(--site-text)] whitespace-nowrap">
              {safeBrandName}
            </span>
            <div
              role="group"
              aria-label={t.langSwitchLabel}
              className="inline-flex items-center p-0.5 rounded-lg border border-[var(--site-border)] bg-[var(--site-surface)] shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('tr')}
                aria-pressed={lang === 'tr'}
                className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'tr'
                    ? 'bg-[var(--site-text)] text-[var(--site-bg)]'
                    : 'text-[var(--site-muted)] hover:text-[var(--site-text)]'
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[var(--site-text)] text-[var(--site-bg)]'
                    : 'text-[var(--site-muted)] hover:text-[var(--site-text)]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="max-w-xl w-full rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)] p-8 sm:p-12 text-center space-y-4">
            <div
              className="w-2.5 h-2.5 rounded-full mx-auto"
              style={{ backgroundColor: site.accentColor || DEFAULT_PORTFOLIO_SITE.accentColor }}
            />
            <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)]">
              {t.quotaTitle}
            </h1>
            <p className="text-sm sm:text-base text-[var(--site-muted)] leading-relaxed">
              {t.quotaSubtitle}
            </p>
          </div>
        </main>

        <footer className="border-t border-[var(--site-border)]">
          <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4 text-xs text-[var(--site-muted)]">
            <span>
              © {new Date().getFullYear()} {safeBrandName}
            </span>
            <button
              type="button"
              onClick={() => setStudioOpen(true)}
              className="text-[var(--site-subtle)] hover:text-[var(--site-text)] transition-colors cursor-pointer"
            >
              {isAdmin ? t.adminPanel : t.adminSignIn}
            </button>
          </div>
        </footer>

        <AdminStudioModal
          isOpen={studioOpen}
          onClose={() => setStudioOpen(false)}
          user={user}
          isAdmin={isAdmin}
          authLoading={!authReady}
          site={site}
          projects={projects}
          services={services}
          experiences={experiences}
          gallery={gallery}
          businessCards={businessCards}
          messages={messages}
        />
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col site-theme-root">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[var(--site-bg)]/90 backdrop-blur border-b border-[var(--site-border)] text-[var(--site-text)]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            className="text-lg font-display font-bold tracking-tight text-[var(--site-text)] whitespace-nowrap shrink-0"
          >
            {site.brandName}
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label={t.navLabel}
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--site-muted)]"
          >
            <a
              href="#projeler"
              className="hover:text-[var(--site-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navProjects}
            </a>
            <a
              href="#kartvizitler"
              className="hover:text-[var(--site-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navCards}
            </a>
            <a
              href="#galeri"
              className="hover:text-[var(--site-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navGallery}
            </a>
            <a
              href="#yetenekler"
              className="hover:text-[var(--site-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navCapabilities}
            </a>
            <a
              href="#iletisim"
              className="hover:text-[var(--site-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navContact}
            </a>
          </nav>

          {/* Zone 3: 1 primary action (pure showcase CTA for visitors; Panel button only for signed-in owner) */}
          <div className="flex items-center shrink-0">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setStudioOpen(true)}
                style={{ backgroundColor: site.accentColor, color: accentContrast }}
                className="px-4 py-2 text-xs font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.adminPanel}
              </button>
            ) : (
              <a
                href="#iletisim"
                className="px-4 py-2 text-xs font-medium bg-[var(--site-text)] text-[var(--site-bg)] rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {t.contactCta}
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Clean Editorial Hero Split */}
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-mono text-[var(--site-muted)] tracking-wide">
                    <span>{pickLocalized(lang, site.roleTitle, site.roleTitleEn)}</span>
                    <span className="mx-2 opacity-60" aria-hidden="true">
                      ·
                    </span>
                    <span>{pickLocalized(lang, site.location, site.locationEn)}</span>
                  </p>

                  {/* Bilingual TR / EN Switcher */}
                  <div
                    role="group"
                    aria-label={t.langSwitchLabel}
                    className="inline-flex items-center p-0.5 rounded-lg border border-[var(--site-border)] bg-[var(--site-surface)] shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setLang('tr')}
                      aria-pressed={lang === 'tr'}
                      className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        lang === 'tr'
                          ? 'bg-[var(--site-text)] text-[var(--site-bg)]'
                          : 'text-[var(--site-muted)] hover:text-[var(--site-text)]'
                      }`}
                    >
                      TR
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      aria-pressed={lang === 'en'}
                      className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        lang === 'en'
                          ? 'bg-[var(--site-text)] text-[var(--site-bg)]'
                          : 'text-[var(--site-muted)] hover:text-[var(--site-text)]'
                      }`}
                    >
                      EN
                    </button>
                  </div>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-display font-bold tracking-tight leading-[1.06] text-[var(--site-text)] text-balance">
                  {pickLocalized(lang, site.heroHeadline, site.heroHeadlineEn)}
                </h1>

                <p className="text-base sm:text-lg text-[var(--site-muted)] leading-relaxed max-w-2xl">
                  {pickLocalized(lang, site.heroLead, site.heroLeadEn)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-[var(--site-border)]">
                <a
                  href="#projeler"
                  style={{ backgroundColor: site.accentColor, color: accentContrast }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <span>{t.exploreProjects}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>

                <a
                  href="#iletisim"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[var(--site-border-strong)] text-[var(--site-text)] hover:bg-[var(--site-surface)] transition-colors whitespace-nowrap"
                >
                  <span>{t.contactCta}</span>
                </a>

                <span className="text-xs text-[var(--site-subtle)] sm:ml-auto">
                  {pickLocalized(lang, site.availabilityText, site.availabilityTextEn)}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-[var(--site-border)] bg-[var(--site-surface-alt)]">
                <SafeImage
                  src={site.heroImageUrl}
                  alt={`${site.fullName} — ${t.studioPortraitAlt}`}
                  fallbackTitle={site.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Metrics Strip */}
        {site.metrics.length > 0 && (
          <section className="max-w-6xl mx-auto px-6 pb-12">
            <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--site-border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--site-border)] bg-[var(--site-surface)] rounded-xl overflow-hidden">
              {site.metrics.map((metric, idx) => (
                <div key={idx} className="px-6 py-5">
                  <p className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] tabular-nums">
                    {metric.value}
                  </p>
                  <p className="text-xs text-[var(--site-muted)] mt-1">
                    {pickLocalized(lang, metric.label, metric.labelEn)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Subtle Editorial Marquee Ribbon */}
        <div
          aria-hidden="true"
          className="border-t border-b border-[var(--site-border)] bg-[var(--site-surface)] py-3 overflow-hidden select-none"
        >
          <div className="animate-marquee text-xs font-mono text-[var(--site-muted)] tracking-wide">
            <span className="px-6">{t.marqueeText}</span>
            <span className="px-6">{t.marqueeText}</span>
            <span className="px-6">{t.marqueeText}</span>
            <span className="px-6">{t.marqueeText}</span>
          </div>
        </div>

        {/* Selected Works Bento Grid */}
        <section id="projeler" className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-mono text-[var(--site-muted)]">{t.selectedWorksKicker}</p>
              <h2 className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] text-balance">
                {t.selectedWorksHeading}
              </h2>
            </div>

            {/* Interactive Category Filter Tabs */}
            <div
              role="tablist"
              aria-label={t.categoryFilterLabel}
              className="flex flex-wrap items-center gap-1 p-1 bg-[var(--site-surface-alt)] border border-[var(--site-border)] rounded-lg self-start md:self-auto"
            >
              {categories.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === cat.key
                      ? 'bg-[var(--site-text)] text-[var(--site-bg)]'
                      : 'text-[var(--site-muted)] hover:text-[var(--site-text)]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="bg-[var(--site-surface)] border border-[var(--site-border)] rounded-2xl p-12 text-center space-y-3">
              <p className="text-sm font-medium text-[var(--site-text)]">{t.noProjectsTitle}</p>
              <p className="text-xs text-[var(--site-muted)]">{t.noProjectsHint}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredProjects.map((project, index) => {
                const isWide =
                  activeCategory === ALL_CATEGORY_KEY &&
                  (project.featured || index === 0) &&
                  index === 0;
                const projectTitle = pickLocalized(lang, project.title, project.titleEn);
                const projectCategory = pickLocalized(lang, project.category, project.categoryEn);
                const projectSummary = pickLocalized(lang, project.summary, project.summaryEn);
                return (
                  <article
                    key={project.id}
                    style={{ animationDelay: `${Math.min(index * 60, 300)}ms` }}
                    className={`animate-fade-in-up group bg-[var(--site-surface)] border border-[var(--site-border)] rounded-2xl overflow-hidden transition-colors hover:border-[var(--site-border-strong)] ${
                      isWide ? 'md:col-span-2' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxProject(project)}
                      className="w-full text-left flex flex-col h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-text)]"
                    >
                      <div
                        className={`w-full overflow-hidden bg-[var(--site-surface-alt)] border-b border-[var(--site-border)] ${
                          isWide ? 'aspect-[16/9] md:aspect-[21/10]' : 'aspect-[4/3]'
                        }`}
                      >
                        <SafeImage
                          src={project.imageUrl}
                          alt={projectTitle}
                          fallbackTitle={projectTitle}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      </div>

                      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-xs text-[var(--site-muted)] font-mono tabular-nums">
                            <span>{projectCategory}</span>
                            <span aria-hidden="true">·</span>
                            <span>{project.client}</span>
                            <span aria-hidden="true">·</span>
                            <span>{project.year}</span>
                          </div>
                          <h3 className="text-lg md:text-xl font-display font-semibold tracking-tight text-[var(--site-text)] group-hover:underline underline-offset-4">
                            {projectTitle}
                          </h3>
                          <p className="text-sm text-[var(--site-muted)] leading-relaxed line-clamp-2 max-w-2xl">
                            {projectSummary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 text-xs font-medium text-[var(--site-text)]">
                          <span>{t.openCaseStudy}</span>
                          <ArrowUpRight className="w-4 h-4 text-[var(--site-muted)] group-hover:text-[var(--site-text)] transition-colors" />
                        </div>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Business Cards Showcase (Front & Back Side by Side) */}
        <section id="kartvizitler" className="border-t border-[var(--site-border)] bg-[var(--site-surface)]">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-mono text-[var(--site-muted)]">{t.cardsKicker}</p>
                <h2 className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] text-balance">
                  {t.cardsHeading}
                </h2>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="text-xs font-medium text-[var(--site-muted)] hover:text-[var(--site-text)] underline underline-offset-4 self-start sm:self-auto cursor-pointer whitespace-nowrap"
                >
                  {t.manageCards}
                </button>
              )}
            </div>

            {visibleBusinessCards.length === 0 ? (
              <div className="bg-[var(--site-bg)] border border-[var(--site-border)] rounded-2xl p-10 text-center space-y-2">
                <p className="text-sm font-medium text-[var(--site-text)]">{t.noCardsTitle}</p>
                {isAdmin && (
                  <p className="text-xs text-[var(--site-muted)]">{t.noCardsAdminHint}</p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {visibleBusinessCards.map((card, idx) => {
                  const cardTitle =
                    pickLocalized(lang, card.title, card.titleEn) ||
                    `${t.cardUntitledPrefix}${idx + 1}`;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setLightboxCard(card)}
                      className="group text-left bg-[var(--site-bg)] border border-[var(--site-border)] rounded-2xl p-4 sm:p-5 transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.015] motion-reduce:hover:scale-100 hover:border-[var(--site-border-strong)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-text)] flex flex-col gap-4"
                    >
                      <div className="grid grid-cols-2 gap-3 sm:gap-4">
                        <div className="space-y-1.5">
                          <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface-alt)]">
                            <SafeImage
                              src={card.frontImageUrl}
                              alt={`${cardTitle} — ${t.frontSide}`}
                              fallbackTitle={t.frontSide}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <p className="text-[11px] font-mono text-[var(--site-subtle)]">
                            {t.frontSide}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface-alt)]">
                            <SafeImage
                              src={card.backImageUrl}
                              alt={`${cardTitle} — ${t.backSide}`}
                              fallbackTitle={t.backSide}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <p className="text-[11px] font-mono text-[var(--site-subtle)]">
                            {t.backSide}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--site-border)]">
                        <span className="text-sm font-display font-medium text-[var(--site-text)] truncate">
                          {cardTitle}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--site-muted)] group-hover:text-[var(--site-text)] transition-colors shrink-0">
                          <span>{t.inspect}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Responsive Photo Gallery (3 per row on desktop, 2 per row on mobile) */}
        <section id="galeri" className="border-t border-[var(--site-border)] bg-[var(--site-bg)]">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-mono text-[var(--site-muted)]">{t.galleryKicker}</p>
                <h2 className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] text-balance">
                  {t.galleryHeading}
                </h2>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="text-xs font-medium text-[var(--site-muted)] hover:text-[var(--site-text)] underline underline-offset-4 self-start sm:self-auto cursor-pointer whitespace-nowrap"
                >
                  {t.manageGallery}
                </button>
              )}
            </div>

            {visibleGallery.length === 0 ? (
              <div className="bg-[var(--site-surface)] border border-[var(--site-border)] rounded-2xl p-10 text-center space-y-2">
                <p className="text-sm font-medium text-[var(--site-text)]">{t.noGalleryTitle}</p>
                {isAdmin && (
                  <p className="text-xs text-[var(--site-muted)]">{t.noGalleryAdminHint}</p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                {visibleGallery.map((photo, idx) => {
                  const photoTitle = pickLocalized(lang, photo.title, photo.titleEn);
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setLightboxPhoto(photo)}
                      className="group text-left bg-[var(--site-surface)] border border-[var(--site-border)] rounded-xl overflow-hidden transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02] motion-reduce:hover:scale-100 hover:border-[var(--site-border-strong)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-text)]"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--site-surface-alt)]">
                        <SafeImage
                          src={photo.imageUrl}
                          alt={photoTitle || `${t.galleryPhotoFallback} ${idx + 1}`}
                          fallbackTitle={photoTitle || t.galleryPhotoFallback}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      {photoTitle && (
                        <div className="px-3.5 py-2.5 border-t border-[var(--site-border)]">
                          <p className="text-xs text-[var(--site-muted)] truncate">{photoTitle}</p>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Capabilities / Services */}
        <section id="yetenekler" className="border-t border-[var(--site-border)] bg-[var(--site-surface)]">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-mono text-[var(--site-muted)]">{t.capabilitiesKicker}</p>
                <h2 className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] text-balance">
                  {t.capabilitiesHeading}
                </h2>
              </div>

              <div className="lg:col-span-8 divide-y divide-[var(--site-border)] border-t border-b border-[var(--site-border)]">
                {visibleServices.map((srv, idx) => (
                  <div
                    key={srv.id}
                    className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start"
                  >
                    <div className="sm:col-span-5">
                      <h3 className="text-base font-display font-semibold text-[var(--site-text)]">
                        <span className="font-mono tabular-nums text-[var(--site-subtle)] mr-2">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        {pickLocalized(lang, srv.title, srv.titleEn)}
                      </h3>
                    </div>
                    <div className="sm:col-span-7 space-y-2">
                      <p className="text-sm text-[var(--site-muted)] leading-relaxed">
                        {pickLocalized(lang, srv.description, srv.descriptionEn)}
                      </p>
                      <p className="text-xs text-[var(--site-subtle)]">
                        {pickLocalized(lang, srv.deliverables, srv.deliverablesEn)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* About & Career Timeline */}
        <section id="deneyim" className="border-t border-[var(--site-border)] bg-[var(--site-bg)]">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start gap-6">
                  <div className="shrink-0">
                    <AboutPortrait
                      imageUrl={site.aboutImageUrl}
                      fullName={site.fullName}
                    />
                  </div>
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-mono text-[var(--site-muted)]">{t.aboutKicker}</p>
                    <h2 className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] text-balance">
                      {site.fullName} {t.aboutSuffix}
                    </h2>
                  </div>
                </div>
                <p className="text-sm md:text-[15px] text-[var(--site-muted)] leading-relaxed whitespace-pre-line">
                  {pickLocalized(lang, site.aboutText, site.aboutTextEn)}
                </p>
              </div>

              <div className="lg:col-span-7 divide-y divide-[var(--site-border)] border border-[var(--site-border)] bg-[var(--site-surface)] rounded-2xl px-6">
                {visibleExperiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
                  >
                    <div className="sm:col-span-4">
                      <p className="text-xs font-mono tabular-nums text-[var(--site-muted)]">
                        {pickLocalized(lang, exp.period, exp.periodEn)}
                      </p>
                    </div>
                    <div className="sm:col-span-8 space-y-1">
                      <h3 className="text-sm font-semibold text-[var(--site-text)]">
                        {pickLocalized(lang, exp.role, exp.roleEn)}{' '}
                        <span className="text-[var(--site-subtle)] font-normal">·</span>{' '}
                        <span className="font-normal text-[var(--site-muted)]">{exp.company}</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--site-muted)] leading-relaxed">
                        {pickLocalized(lang, exp.summary, exp.summaryEn)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="iletisim" className="border-t border-[var(--site-border)] bg-[var(--site-surface)]">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-mono text-[var(--site-muted)]">{t.contactKicker}</p>
                  <h2 className="text-2xl md:text-3xl font-display font-semibold tracking-tight text-[var(--site-text)] text-balance">
                    {t.contactHeading}
                  </h2>
                  <p className="text-sm text-[var(--site-muted)] leading-relaxed">
                    {t.contactIntro}
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--site-border)]">
                  <p className="text-xs text-[var(--site-subtle)]">{t.directEmail}</p>
                  <a
                    href={`mailto:${site.contactEmail}`}
                    className="text-base font-medium text-[var(--site-text)] hover:underline underline-offset-4"
                  >
                    {site.contactEmail}
                  </a>
                </div>

                {socialLinks.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[var(--site-border)]">
                    <p className="text-xs text-[var(--site-subtle)]">{t.linksLabel}</p>
                    <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-[var(--site-text)]">
                      {socialLinks.map((social) => (
                        <a
                          key={social.label}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline underline-offset-4"
                        >
                          <span>{social.label}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--site-muted)]" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleContactSubmit}
                  className="bg-[var(--site-bg)] border border-[var(--site-border)] rounded-2xl p-6 md:p-8 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="senderName"
                        className="block text-xs font-medium text-[var(--site-muted)] mb-1.5"
                      >
                        {t.senderNameLabel}
                      </label>
                      <input
                        id="senderName"
                        type="text"
                        required
                        minLength={BLUEPRINT_LIMITS.senderName.min}
                        maxLength={BLUEPRINT_LIMITS.senderName.max}
                        value={contactForm.senderName}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, senderName: e.target.value })
                        }
                        placeholder={t.senderNamePlaceholder}
                        className="w-full px-3.5 py-2.5 text-sm bg-[var(--site-surface)] text-[var(--site-text)] placeholder:text-[var(--site-subtle)] border border-[var(--site-border)] rounded-lg focus:outline-none focus:border-[var(--site-border-strong)]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="senderEmail"
                        className="block text-xs font-medium text-[var(--site-muted)] mb-1.5"
                      >
                        {t.senderEmailLabel}
                      </label>
                      <input
                        id="senderEmail"
                        type="email"
                        required
                        minLength={BLUEPRINT_LIMITS.senderEmail.min}
                        maxLength={BLUEPRINT_LIMITS.senderEmail.max}
                        value={contactForm.senderEmail}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, senderEmail: e.target.value })
                        }
                        placeholder={t.senderEmailPlaceholder}
                        className="w-full px-3.5 py-2.5 text-sm bg-[var(--site-surface)] text-[var(--site-text)] placeholder:text-[var(--site-subtle)] border border-[var(--site-border)] rounded-lg focus:outline-none focus:border-[var(--site-border-strong)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="subject"
                      className="block text-xs font-medium text-[var(--site-muted)] mb-1.5"
                    >
                      {t.subjectLabel}
                    </label>
                    <input
                      id="subject"
                      type="text"
                      required
                      minLength={BLUEPRINT_LIMITS.subject.min}
                      maxLength={BLUEPRINT_LIMITS.subject.max}
                      value={contactForm.subject}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, subject: e.target.value })
                      }
                      placeholder={t.subjectPlaceholder}
                      className="w-full px-3.5 py-2.5 text-sm bg-[var(--site-surface)] text-[var(--site-text)] placeholder:text-[var(--site-subtle)] border border-[var(--site-border)] rounded-lg focus:outline-none focus:border-[var(--site-border-strong)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="messageBody"
                      className="block text-xs font-medium text-[var(--site-muted)] mb-1.5"
                    >
                      {t.messageLabel}
                    </label>
                    <textarea
                      id="messageBody"
                      rows={4}
                      required
                      minLength={BLUEPRINT_LIMITS.messageBody.min}
                      maxLength={BLUEPRINT_LIMITS.messageBody.max}
                      value={contactForm.message}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, message: e.target.value })
                      }
                      placeholder={t.messagePlaceholder}
                      className="w-full px-3.5 py-2.5 text-sm bg-[var(--site-surface)] text-[var(--site-text)] placeholder:text-[var(--site-subtle)] border border-[var(--site-border)] rounded-lg focus:outline-none focus:border-[var(--site-border-strong)]"
                    />
                  </div>

                  {contactStatus && (
                    <div
                      className={`p-3 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                        contactStatus.type === 'success'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                      }`}
                    >
                      {contactStatus.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
                      <span>{contactStatus.text}</span>
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={contactBusy}
                      style={{ backgroundColor: site.accentColor, color: accentContrast }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{contactBusy ? t.sendingMessage : t.sendMessage}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[var(--site-border)] bg-[var(--site-bg)]">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--site-muted)]">
          <p>
            © {new Date().getFullYear()} {site.fullName}. {t.allRightsReserved}
          </p>
          <div className="flex items-center gap-6">
            <div
              role="group"
              aria-label={t.langSwitchLabel}
              className="inline-flex items-center gap-1 font-mono"
            >
              <button
                type="button"
                onClick={() => setLang('tr')}
                className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                  lang === 'tr'
                    ? 'text-[var(--site-text)] font-semibold underline underline-offset-4'
                    : 'text-[var(--site-subtle)] hover:text-[var(--site-text)]'
                }`}
              >
                TR
              </button>
              <span aria-hidden="true" className="opacity-40">
                /
              </span>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                  lang === 'en'
                    ? 'text-[var(--site-text)] font-semibold underline underline-offset-4'
                    : 'text-[var(--site-subtle)] hover:text-[var(--site-text)]'
                }`}
              >
                EN
              </button>
            </div>
            <a href="#top" className="hover:text-[var(--site-text)] transition-colors">
              {t.backToTop}
            </a>
            <button
              type="button"
              onClick={() => setStudioOpen(true)}
              className="text-[var(--site-subtle)] hover:text-[var(--site-text)] transition-colors cursor-pointer"
            >
              {isAdmin ? t.adminPanel : t.adminSignIn}
            </button>
          </div>
        </div>
      </footer>

      {/* Case Study Lightbox */}
      <ProjectLightbox
        project={lightboxProject}
        lang={lang}
        onClose={() => setLightboxProject(null)}
        onPrev={() => handleLightboxNav(-1)}
        onNext={() => handleLightboxNav(1)}
        hasMultiple={filteredProjects.length > 1}
        accentColor={site.accentColor}
      />

      {/* Gallery Photo Lightbox */}
      <GalleryLightbox
        photo={lightboxPhoto}
        lang={lang}
        onClose={() => setLightboxPhoto(null)}
        onPrev={() => handleGalleryNav(-1)}
        onNext={() => handleGalleryNav(1)}
        hasMultiple={visibleGallery.length > 1}
      />

      {/* Business Card Lightbox */}
      <BusinessCardLightbox
        card={lightboxCard}
        lang={lang}
        onClose={() => setLightboxCard(null)}
        onPrev={() => handleCardNav(-1)}
        onNext={() => handleCardNav(1)}
        hasMultiple={visibleBusinessCards.length > 1}
      />

      {/* Live Admin Studio Drawer */}
      <AdminStudioModal
        isOpen={studioOpen}
        onClose={() => setStudioOpen(false)}
        user={user}
        isAdmin={isAdmin}
        authLoading={!authReady}
        site={site}
        projects={projects}
        services={services}
        experiences={experiences}
        gallery={gallery}
        businessCards={businessCards}
        messages={messages}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioWorkspace />
    </ErrorBoundary>
  );
}
