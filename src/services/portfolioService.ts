import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_EXPERIENCES,
  DEFAULT_PORTFOLIO_SITE,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
} from '../data/defaultPortfolio';
import { db, handleFirestoreError, OperationType, PRIMARY_ADMIN_EMAIL } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  BusinessCardItem,
  ContactMessageItem,
  EMAIL_REGEX,
  ExperienceItem,
  GalleryPhoto,
  HEX_COLOR_REGEX,
  PortfolioSite,
  ProjectItem,
  ServiceItem,
  VALID_ID_REGEX,
} from '../types/portfolio';

const SITE_DOC_PATH = 'portfolio/main';

const utf8Encoder = new TextEncoder();

function utf8ByteLength(str: string): number {
  return utf8Encoder.encode(str).length;
}

function clampStr(val: string | undefined, maxBytes: number): string {
  const cleaned = (val ?? '').trim();
  if (!cleaned || utf8ByteLength(cleaned) <= maxBytes) {
    return cleaned;
  }
  let out = '';
  let bytes = 0;
  for (const ch of cleaned) {
    const chBytes = utf8ByteLength(ch);
    if (bytes + chBytes > maxBytes) break;
    out += ch;
    bytes += chBytes;
  }
  return out.trimEnd();
}

function validateImageUrlField(val: string | undefined, maxBytes: number, label: string): string {
  const cleaned = (val ?? '').trim();
  const byteLen = utf8ByteLength(cleaned);
  if (byteLen > maxBytes) {
    throw new Error(
      `${label} boyutu Firestore sınırını aşıyor (${Math.round(byteLen / 1000)} KB > ${Math.round(maxBytes / 1000)} KB). Lütfen dosya yükleme butonunu kullanın.`
    );
  }
  return cleaned;
}

function makeSlugId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  const id = `${prefix}-${Date.now()}-${randomPart}`;
  return VALID_ID_REGEX.test(id) ? id : `${prefix}-${Date.now()}`;
}

function normalizeHex(val: string | undefined, fallback: string): string {
  const cleaned = (val ?? '').trim();
  const withHash = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
  return HEX_COLOR_REGEX.test(withHash) ? withHash.toUpperCase() : fallback;
}

function logSnapshotError(
  error: unknown,
  operationType: OperationType,
  path: string,
  onError?: (err: unknown) => void
) {
  try {
    handleFirestoreError(error, operationType, path);
  } catch (wrapped) {
    if (onError) {
      onError(wrapped);
    }
  }
}

export function isQuotaExceededError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code).toLowerCase()
      : '';
  if (code.includes('resource-exhausted') || code.includes('resource_exhausted')) {
    return true;
  }

  const rawMsg = error instanceof Error ? error.message : String(error ?? '');
  const lower = rawMsg.toLowerCase();
  if (
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('resource-exhausted')
  ) {
    return true;
  }

  return false;
}

const FIRESTORE_WRITE_TIMEOUT_MS = 15000;

async function withTimeout<T>(promise: Promise<T>, label = 'Veritabanı işlemi'): Promise<T> {
  let timerId: number | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = window.setTimeout(() => {
      reject(
        new Error(
          `${label} zaman aşımına uğradı. İnternet bağlantınızı kontrol edip tekrar deneyin.`
        )
      );
    }, FIRESTORE_WRITE_TIMEOUT_MS);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  }
}

export function sanitizeSitePayload(input: PortfolioSite): PortfolioSite {
  const metrics = (input.metrics || [])
    .slice(0, BLUEPRINT_LIMITS.maxMetrics)
    .map((m) => ({
      value: clampStr(m.value, BLUEPRINT_LIMITS.metricValue.max) || '-',
      label: clampStr(m.label, BLUEPRINT_LIMITS.metricLabel.max) || 'Metrik',
      labelEn: clampStr(m.labelEn, BLUEPRINT_LIMITS.metricLabel.max),
    }));

  return {
    brandName: clampStr(input.brandName, BLUEPRINT_LIMITS.brandName.max) || 'Portfolyo',
    fullName: clampStr(input.fullName, BLUEPRINT_LIMITS.fullName.max) || 'İsim Soyisim',
    roleTitle: clampStr(input.roleTitle, BLUEPRINT_LIMITS.roleTitle.max) || 'Tasarımcı',
    roleTitleEn: clampStr(input.roleTitleEn, BLUEPRINT_LIMITS.roleTitle.max),
    location: clampStr(input.location, BLUEPRINT_LIMITS.location.max) || 'İstanbul',
    locationEn: clampStr(input.locationEn, BLUEPRINT_LIMITS.location.max),
    availabilityText:
      clampStr(input.availabilityText, BLUEPRINT_LIMITS.availabilityText.max) ||
      'Yeni projelere açık',
    availabilityTextEn: clampStr(
      input.availabilityTextEn,
      BLUEPRINT_LIMITS.availabilityText.max
    ),
    heroHeadline:
      clampStr(input.heroHeadline, BLUEPRINT_LIMITS.heroHeadline.max) ||
      DEFAULT_PORTFOLIO_SITE.heroHeadline,
    heroHeadlineEn: clampStr(input.heroHeadlineEn, BLUEPRINT_LIMITS.heroHeadline.max),
    heroLead:
      clampStr(input.heroLead, BLUEPRINT_LIMITS.heroLead.max) ||
      DEFAULT_PORTFOLIO_SITE.heroLead,
    heroLeadEn: clampStr(input.heroLeadEn, BLUEPRINT_LIMITS.heroLead.max),
    heroImageUrl: validateImageUrlField(
      input.heroImageUrl,
      BLUEPRINT_LIMITS.heroImageUrl.max,
      'Kapak görseli'
    ),
    aboutText:
      clampStr(input.aboutText, BLUEPRINT_LIMITS.aboutText.max) ||
      DEFAULT_PORTFOLIO_SITE.aboutText,
    aboutTextEn: clampStr(input.aboutTextEn, BLUEPRINT_LIMITS.aboutText.max),
    aboutImageUrl: validateImageUrlField(
      input.aboutImageUrl,
      BLUEPRINT_LIMITS.aboutImageUrl.max,
      'Hakkımda fotoğrafı'
    ),
    contactEmail:
      clampStr(input.contactEmail, BLUEPRINT_LIMITS.contactEmail.max) ||
      'merhaba@ornek.com',
    socialGithub: clampStr(input.socialGithub, BLUEPRINT_LIMITS.socialUrl.max),
    socialLinkedin: clampStr(input.socialLinkedin, BLUEPRINT_LIMITS.socialUrl.max),
    socialInstagram: clampStr(input.socialInstagram, BLUEPRINT_LIMITS.socialUrl.max),
    socialBehance: clampStr(input.socialBehance, BLUEPRINT_LIMITS.socialUrl.max),
    accentColor: normalizeHex(input.accentColor, '#3B82F6'),
    bgColor: normalizeHex(input.bgColor, '#050505'),
    textColor: normalizeHex(input.textColor, '#F4F4F5'),
    fontFamily: clampStr(input.fontFamily, BLUEPRINT_LIMITS.fontFamily.max) || 'bricolage',
    metrics,
  };
}

export async function checkIsAdminUser(
  _uid: string,
  email: string | null | undefined,
  emailVerified: boolean | undefined
): Promise<boolean> {
  if (!emailVerified || !email) return false;
  return email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

export function subscribePortfolioSite(
  onData: (site: PortfolioSite | null, exists: boolean) => void,
  onError?: (err: unknown) => void
) {
  return onSnapshot(
    doc(db, 'portfolio', 'main'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as PortfolioSite, true);
      } else {
        onData(null, false);
      }
    },
    (error) => {
      logSnapshotError(error, OperationType.GET, SITE_DOC_PATH, onError);
    }
  );
}

export function subscribeProjects(
  isAdmin: boolean,
  onData: (items: ProjectItem[], hasDocs: boolean) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, 'projects');
  const q = isAdmin ? colRef : query(colRef, where('published', '==', true));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ProjectItem, 'id'>), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(items, !snap.empty);
    },
    (error) => {
      logSnapshotError(error, OperationType.LIST, 'projects', onError);
    }
  );
}

export function subscribeServices(
  isAdmin: boolean,
  onData: (items: ServiceItem[], hasDocs: boolean) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, 'services');
  const q = isAdmin ? colRef : query(colRef, where('published', '==', true));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ServiceItem, 'id'>), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(items, !snap.empty);
    },
    (error) => {
      logSnapshotError(error, OperationType.LIST, 'services', onError);
    }
  );
}

export function subscribeExperiences(
  isAdmin: boolean,
  onData: (items: ExperienceItem[], hasDocs: boolean) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, 'experiences');
  const q = isAdmin ? colRef : query(colRef, where('published', '==', true));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ExperienceItem, 'id'>), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(items, !snap.empty);
    },
    (error) => {
      logSnapshotError(error, OperationType.LIST, 'experiences', onError);
    }
  );
}

export function subscribeMessages(
  onData: (items: ContactMessageItem[]) => void,
  onError?: (err: unknown) => void
) {
  return onSnapshot(
    collection(db, 'messages'),
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ContactMessageItem, 'id'>), id: d.id }))
        .sort((a, b) => {
          const secA = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const secB = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return secB - secA;
        });
      onData(items);
    },
    (error) => {
      logSnapshotError(error, OperationType.LIST, 'messages', onError);
    }
  );
}

export function subscribeGallery(
  isAdmin: boolean,
  onData: (items: GalleryPhoto[]) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, 'gallery');
  const q = isAdmin ? colRef : query(colRef, where('published', '==', true));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<GalleryPhoto, 'id'>), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(items);
    },
    (error) => {
      logSnapshotError(error, OperationType.LIST, 'gallery', onError);
    }
  );
}

export function subscribeBusinessCards(
  isAdmin: boolean,
  onData: (items: BusinessCardItem[]) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, 'businessCards');
  const q = isAdmin ? colRef : query(colRef, where('published', '==', true));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<BusinessCardItem, 'id'>), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      onData(items);
    },
    (error) => {
      logSnapshotError(error, OperationType.LIST, 'businessCards', onError);
    }
  );
}

export async function seedInitialPortfolioIfEmpty(): Promise<boolean> {
  try {
    const siteSnap = await getDoc(doc(db, 'portfolio', 'main'));
    if (siteSnap.exists()) {
      return false;
    }

    const batch = writeBatch(db);
    const sanitizedSite = sanitizeSitePayload(DEFAULT_PORTFOLIO_SITE);
    batch.set(doc(db, 'portfolio', 'main'), {
      ...sanitizedSite,
      updatedAt: serverTimestamp(),
    });

    for (const proj of DEFAULT_PROJECTS) {
      const { id, ...rest } = proj;
      batch.set(doc(db, 'projects', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const srv of DEFAULT_SERVICES) {
      const { id, ...rest } = srv;
      batch.set(doc(db, 'services', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const exp of DEFAULT_EXPERIENCES) {
      const { id, ...rest } = exp;
      batch.set(doc(db, 'experiences', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await withTimeout(batch.commit(), 'Başlangıç verileri yüklenemedi');
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SITE_DOC_PATH);
  }
}

export async function resetPortfolioToDefaults(): Promise<void> {
  try {
    const [projs, srvs, exps] = await Promise.all([
      getDocs(collection(db, 'projects')),
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'experiences')),
    ]);

    const batch = writeBatch(db);
    projs.docs.forEach((d) => batch.delete(d.ref));
    srvs.docs.forEach((d) => batch.delete(d.ref));
    exps.docs.forEach((d) => batch.delete(d.ref));

    const sanitizedSite = sanitizeSitePayload(DEFAULT_PORTFOLIO_SITE);
    batch.set(doc(db, 'portfolio', 'main'), {
      ...sanitizedSite,
      updatedAt: serverTimestamp(),
    });

    for (const proj of DEFAULT_PROJECTS) {
      const { id, ...rest } = proj;
      batch.set(doc(db, 'projects', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const srv of DEFAULT_SERVICES) {
      const { id, ...rest } = srv;
      batch.set(doc(db, 'services', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const exp of DEFAULT_EXPERIENCES) {
      const { id, ...rest } = exp;
      batch.set(doc(db, 'experiences', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await withTimeout(batch.commit(), 'Sıfırlama işlemi');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SITE_DOC_PATH);
  }
}

export async function savePortfolioSite(input: PortfolioSite): Promise<void> {
  const sanitized = sanitizeSitePayload(input);
  try {
    await withTimeout(
      setDoc(
        doc(db, 'portfolio', 'main'),
        {
          ...sanitized,
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      ),
      'Tema ve site kaydı'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SITE_DOC_PATH);
  }
}

export async function savePortfolioTheme(
  input: Pick<PortfolioSite, 'accentColor' | 'bgColor' | 'textColor' | 'fontFamily'>,
  fallbackSite?: PortfolioSite
): Promise<void> {
  const themePayload = {
    accentColor: normalizeHex(input.accentColor, '#3B82F6'),
    bgColor: normalizeHex(input.bgColor, '#050505'),
    textColor: normalizeHex(input.textColor, '#F4F4F5'),
    fontFamily: clampStr(input.fontFamily, BLUEPRINT_LIMITS.fontFamily.max) || 'bricolage',
  };

  try {
    await withTimeout(
      updateDoc(doc(db, 'portfolio', 'main'), {
        ...themePayload,
        updatedAt: serverTimestamp(),
      }),
      'Tema ve font kaydı'
    );
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'not-found' && fallbackSite) {
      await savePortfolioSite({
        ...fallbackSite,
        ...themePayload,
      });
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, SITE_DOC_PATH);
  }
}

function sanitizeProjectFields(input: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>) {
  const deliverables = (input.deliverables || [])
    .map((d) => clampStr(d, BLUEPRINT_LIMITS.deliverableMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.maxDeliverables);

  const deliverablesEn = (input.deliverablesEn || [])
    .map((d) => clampStr(d, BLUEPRINT_LIMITS.deliverableMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.maxDeliverables);

  return {
    title: clampStr(input.title, BLUEPRINT_LIMITS.projectTitle.max) || 'Yeni Proje',
    titleEn: clampStr(input.titleEn, BLUEPRINT_LIMITS.projectTitle.max),
    category: clampStr(input.category, BLUEPRINT_LIMITS.projectCategory.max) || 'Genel',
    categoryEn: clampStr(input.categoryEn, BLUEPRINT_LIMITS.projectCategory.max),
    year: clampStr(input.year, BLUEPRINT_LIMITS.projectYear.max).padEnd(4, '6') || '2026',
    client: clampStr(input.client, BLUEPRINT_LIMITS.projectClient.max) || 'Stüdyo',
    role: clampStr(input.role, BLUEPRINT_LIMITS.projectRole.max) || 'Tasarımcı',
    roleEn: clampStr(input.roleEn, BLUEPRINT_LIMITS.projectRole.max),
    summary: clampStr(input.summary, BLUEPRINT_LIMITS.projectSummary.max) || 'Proje özeti.',
    summaryEn: clampStr(input.summaryEn, BLUEPRINT_LIMITS.projectSummary.max),
    description:
      clampStr(input.description, BLUEPRINT_LIMITS.projectDescription.max) ||
      'Proje detayları.',
    descriptionEn: clampStr(input.descriptionEn, BLUEPRINT_LIMITS.projectDescription.max),
    imageUrl: validateImageUrlField(
      input.imageUrl,
      BLUEPRINT_LIMITS.imageUrl.max,
      'Proje görseli'
    ),
    liveUrl: clampStr(input.liveUrl, BLUEPRINT_LIMITS.projectLiveUrl.max),
    deliverables,
    deliverablesEn,
    featured: Boolean(input.featured),
    published: Boolean(input.published),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
  };
}

export async function createProject(
  input: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSlugId('proj');
  const payload = sanitizeProjectFields(input);
  try {
    await withTimeout(
      setDoc(doc(db, 'projects', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      'Proje oluşturma'
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `projects/${id}`);
  }
}

export async function updateProject(
  id: string,
  input: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const payload = sanitizeProjectFields(input);
  try {
    await withTimeout(
      updateDoc(doc(db, 'projects', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      }),
      'Proje güncelleme'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `projects/${id}`);
  }
}

export async function deleteProject(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'projects', id)), 'Proje silme');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
  }
}

export async function swapProjectOrder(a: ProjectItem, b: ProjectItem): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'projects', a.id), {
      sortOrder: b.sortOrder,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'projects', b.id), {
      sortOrder: a.sortOrder,
      updatedAt: serverTimestamp(),
    });
    await withTimeout(batch.commit(), 'Sıralama güncelleme');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'projects');
  }
}

function sanitizeServiceFields(input: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>) {
  return {
    title: clampStr(input.title, BLUEPRINT_LIMITS.serviceTitle.max) || 'Yeni Hizmet',
    titleEn: clampStr(input.titleEn, BLUEPRINT_LIMITS.serviceTitle.max),
    description:
      clampStr(input.description, BLUEPRINT_LIMITS.serviceDescription.max) ||
      'Hizmet açıklaması.',
    descriptionEn: clampStr(input.descriptionEn, BLUEPRINT_LIMITS.serviceDescription.max),
    deliverables:
      clampStr(input.deliverables, BLUEPRINT_LIMITS.serviceDeliverables.max) ||
      'Strateji · Tasarım',
    deliverablesEn: clampStr(input.deliverablesEn, BLUEPRINT_LIMITS.serviceDeliverables.max),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
    published: Boolean(input.published),
  };
}

export async function createService(
  input: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSlugId('srv');
  const payload = sanitizeServiceFields(input);
  try {
    await withTimeout(
      setDoc(doc(db, 'services', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      'Hizmet ekleme'
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `services/${id}`);
  }
}

export async function updateService(
  id: string,
  input: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const payload = sanitizeServiceFields(input);
  try {
    await withTimeout(
      updateDoc(doc(db, 'services', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      }),
      'Hizmet güncelleme'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `services/${id}`);
  }
}

export async function deleteService(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'services', id)), 'Hizmet silme');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

function sanitizeExperienceFields(
  input: Omit<ExperienceItem, 'id' | 'createdAt' | 'updatedAt'>
) {
  return {
    period: clampStr(input.period, BLUEPRINT_LIMITS.expPeriod.max) || '2026',
    periodEn: clampStr(input.periodEn, BLUEPRINT_LIMITS.expPeriod.max),
    role: clampStr(input.role, BLUEPRINT_LIMITS.expRole.max) || 'Pozisyon',
    roleEn: clampStr(input.roleEn, BLUEPRINT_LIMITS.expRole.max),
    company: clampStr(input.company, BLUEPRINT_LIMITS.expCompany.max) || 'Kurum',
    summary: clampStr(input.summary, BLUEPRINT_LIMITS.expSummary.max) || 'Sorumluluk özeti.',
    summaryEn: clampStr(input.summaryEn, BLUEPRINT_LIMITS.expSummary.max),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
    published: Boolean(input.published),
  };
}

export async function createExperience(
  input: Omit<ExperienceItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSlugId('exp');
  const payload = sanitizeExperienceFields(input);
  try {
    await withTimeout(
      setDoc(doc(db, 'experiences', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      'Deneyim ekleme'
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `experiences/${id}`);
  }
}

export async function updateExperience(
  id: string,
  input: Omit<ExperienceItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const payload = sanitizeExperienceFields(input);
  try {
    await withTimeout(
      updateDoc(doc(db, 'experiences', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      }),
      'Deneyim güncelleme'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `experiences/${id}`);
  }
}

export async function deleteExperience(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'experiences', id)), 'Deneyim silme');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `experiences/${id}`);
  }
}

export async function submitContactMessage(input: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}): Promise<void> {
  const senderName = clampStr(input.senderName, BLUEPRINT_LIMITS.senderName.max);
  const senderEmail = clampStr(input.senderEmail, BLUEPRINT_LIMITS.senderEmail.max);
  const subject = clampStr(input.subject, BLUEPRINT_LIMITS.subject.max);
  const message = clampStr(input.message, BLUEPRINT_LIMITS.messageBody.max);

  if (senderName.length < BLUEPRINT_LIMITS.senderName.min) {
    throw new Error('Lütfen adınızı ve soyadınızı en az 2 karakter olarak girin.');
  }
  if (!EMAIL_REGEX.test(senderEmail)) {
    throw new Error('Lütfen geçerli bir e-posta adresi girin.');
  }
  if (subject.length < BLUEPRINT_LIMITS.subject.min) {
    throw new Error('Lütfen bir konu başlığı girin.');
  }
  if (message.length < BLUEPRINT_LIMITS.messageBody.min) {
    throw new Error('Mesajınız en az 10 karakter olmalıdır.');
  }

  const id = makeSlugId('msg');
  try {
    await withTimeout(
      setDoc(doc(db, 'messages', id), {
        senderName,
        senderEmail,
        subject,
        message,
        isRead: false,
        createdAt: serverTimestamp(),
      }),
      'Mesaj gönderimi'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `messages/${id}`);
  }
}

export async function markMessageRead(id: string, isRead: boolean): Promise<void> {
  try {
    await withTimeout(updateDoc(doc(db, 'messages', id), { isRead }), 'Mesaj durumu');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `messages/${id}`);
  }
}

export async function deleteMessage(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'messages', id)), 'Mesaj silme');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `messages/${id}`);
  }
}

function sanitizeGalleryFields(
  input: Omit<GalleryPhoto, 'id' | 'createdAt' | 'updatedAt'>
) {
  const imageUrl = validateImageUrlField(
    input.imageUrl,
    BLUEPRINT_LIMITS.imageUrl.max,
    'Galeri fotoğrafı'
  );
  if (!imageUrl) {
    throw new Error('Lütfen geçerli bir fotoğraf seçin veya görsel URL girin.');
  }
  return {
    title: clampStr(input.title, BLUEPRINT_LIMITS.galleryTitle.max),
    titleEn: clampStr(input.titleEn, BLUEPRINT_LIMITS.galleryTitle.max),
    imageUrl,
    published: Boolean(input.published),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
  };
}

export async function createGalleryPhoto(
  input: Omit<GalleryPhoto, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSlugId('gal');
  const payload = sanitizeGalleryFields(input);
  try {
    await withTimeout(
      setDoc(doc(db, 'gallery', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      'Galeri fotoğrafı ekleme'
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gallery/${id}`);
  }
}

export async function updateGalleryPhoto(
  id: string,
  input: Omit<GalleryPhoto, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const payload = sanitizeGalleryFields(input);
  try {
    await withTimeout(
      updateDoc(doc(db, 'gallery', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      }),
      'Galeri fotoğrafı güncelleme'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gallery/${id}`);
  }
}

export async function deleteGalleryPhoto(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'gallery', id)), 'Galeri fotoğrafı silme');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

export async function swapGalleryOrder(a: GalleryPhoto, b: GalleryPhoto): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'gallery', a.id), {
      sortOrder: b.sortOrder,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'gallery', b.id), {
      sortOrder: a.sortOrder,
      updatedAt: serverTimestamp(),
    });
    await withTimeout(batch.commit(), 'Galeri sıralama güncelleme');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'gallery');
  }
}

function sanitizeBusinessCardFields(
  input: Omit<BusinessCardItem, 'id' | 'createdAt' | 'updatedAt'>
) {
  const frontImageUrl = validateImageUrlField(
    input.frontImageUrl,
    BLUEPRINT_LIMITS.imageUrl.max,
    'Kartvizit ön yüz görseli'
  );
  const backImageUrl = validateImageUrlField(
    input.backImageUrl,
    BLUEPRINT_LIMITS.imageUrl.max,
    'Kartvizit arka yüz görseli'
  );
  if (!frontImageUrl) {
    throw new Error('Lütfen kartvizitin ön yüz görselini yükleyin veya URL girin.');
  }
  if (!backImageUrl) {
    throw new Error('Lütfen kartvizitin arka yüz görselini yükleyin veya URL girin.');
  }
  return {
    title: clampStr(input.title, BLUEPRINT_LIMITS.businessCardTitle.max),
    titleEn: clampStr(input.titleEn, BLUEPRINT_LIMITS.businessCardTitle.max),
    frontImageUrl,
    backImageUrl,
    published: Boolean(input.published),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0))),
  };
}

export async function createBusinessCard(
  input: Omit<BusinessCardItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSlugId('card');
  const payload = sanitizeBusinessCardFields(input);
  try {
    await withTimeout(
      setDoc(doc(db, 'businessCards', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      'Kartvizit ekleme'
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `businessCards/${id}`);
  }
}

export async function updateBusinessCard(
  id: string,
  input: Omit<BusinessCardItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const payload = sanitizeBusinessCardFields(input);
  try {
    await withTimeout(
      updateDoc(doc(db, 'businessCards', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      }),
      'Kartvizit güncelleme'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `businessCards/${id}`);
  }
}

export async function deleteBusinessCard(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'businessCards', id)), 'Kartvizit silme');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businessCards/${id}`);
  }
}

export async function swapBusinessCardOrder(
  a: BusinessCardItem,
  b: BusinessCardItem
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'businessCards', a.id), {
      sortOrder: b.sortOrder,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'businessCards', b.id), {
      sortOrder: a.sortOrder,
      updatedAt: serverTimestamp(),
    });
    await withTimeout(batch.commit(), 'Kartvizit sıralama güncelleme');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'businessCards');
  }
}
