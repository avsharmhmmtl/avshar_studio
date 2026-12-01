import React, { useEffect, useRef, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  LogOut,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth, googleProvider, PRIMARY_ADMIN_EMAIL } from '../firebase';
import {
  createBusinessCard,
  createExperience,
  createGalleryPhoto,
  createProject,
  createService,
  deleteBusinessCard,
  deleteExperience,
  deleteGalleryPhoto,
  deleteMessage,
  deleteProject,
  deleteService,
  markMessageRead,
  resetPortfolioToDefaults,
  savePortfolioSite,
  savePortfolioTheme,
  swapBusinessCardOrder,
  swapGalleryOrder,
  swapProjectOrder,
  updateBusinessCard,
  updateExperience,
  updateGalleryPhoto,
  updateProject,
  updateService,
} from '../services/portfolioService';
import { FONT_PRESETS, getContrastTextForHex, getFontPreset, THEME_PRESETS } from '../data/themes';
import {
  BLUEPRINT_LIMITS,
  BusinessCardItem,
  ContactMessageItem,
  ExperienceItem,
  GalleryPhoto,
  HEX_COLOR_REGEX,
  PortfolioSite,
  ProjectItem,
  ServiceItem,
} from '../types/portfolio';
import { compressImageFileToDataUrl } from '../utils/imageCompression';
import { SafeImage } from './SafeImage';

interface AdminStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  site: PortfolioSite;
  projects: ProjectItem[];
  services: ServiceItem[];
  experiences: ExperienceItem[];
  gallery: GalleryPhoto[];
  businessCards: BusinessCardItem[];
  messages: ContactMessageItem[];
}

type StudioTab = 'profile' | 'theme' | 'projects' | 'cards' | 'gallery' | 'career' | 'inbox';

const EMPTY_PROJECT: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> = {
  title: '',
  titleEn: '',
  category: 'Web & Ürün',
  categoryEn: 'Web & Product',
  year: '2026',
  client: '',
  role: '',
  roleEn: '',
  summary: '',
  summaryEn: '',
  description: '',
  descriptionEn: '',
  imageUrl: '/src/assets/images/project_editorial_web_1795020214060.jpg',
  liveUrl: '',
  deliverables: [],
  deliverablesEn: [],
  featured: false,
  published: true,
  sortOrder: 0,
};

export function AdminStudioModal({
  isOpen,
  onClose,
  user,
  isAdmin,
  authLoading,
  site,
  projects,
  services,
  experiences,
  gallery,
  businessCards,
  messages,
}: AdminStudioModalProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('profile');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const bannerTimerRef = useRef<number | undefined>(undefined);

  // Profile form state (only sync from remote site when modal opens or site updates while idle)
  const [siteDraft, setSiteDraft] = useState<PortfolioSite>(site);
  useEffect(() => {
    if (!busy) {
      setSiteDraft(site);
    }
  }, [site, isOpen]);

  // Project editor state
  const [editingProjectId, setEditingProjectId] = useState<string | 'new' | null>(null);
  const [projectDraft, setProjectDraft] =
    useState<Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>>(EMPTY_PROJECT);
  const [deliverablesText, setDeliverablesText] = useState('');
  const [deliverablesEnText, setDeliverablesEnText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Service editor state
  const [editingServiceId, setEditingServiceId] = useState<string | 'new' | null>(null);
  const [serviceDraft, setServiceDraft] = useState({
    title: '',
    titleEn: '',
    description: '',
    descriptionEn: '',
    deliverables: '',
    deliverablesEn: '',
    published: true,
    sortOrder: 0,
  });

  // Experience editor state
  const [editingExpId, setEditingExpId] = useState<string | 'new' | null>(null);
  const [expDraft, setExpDraft] = useState({
    period: '',
    periodEn: '',
    role: '',
    roleEn: '',
    company: '',
    summary: '',
    summaryEn: '',
    published: true,
    sortOrder: 0,
  });

  const [confirmReset, setConfirmReset] = useState(false);

  // Gallery editor state
  const [editingPhotoId, setEditingPhotoId] = useState<string | 'new' | null>(null);
  const [photoDraft, setPhotoDraft] = useState({
    title: '',
    titleEn: '',
    imageUrl: '',
    published: true,
    sortOrder: 0,
  });
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<string | null>(null);

  // Business cards editor state
  const [editingCardId, setEditingCardId] = useState<string | 'new' | null>(null);
  const [cardDraft, setCardDraft] = useState({
    title: '',
    titleEn: '',
    frontImageUrl: '',
    backImageUrl: '',
    published: true,
    sortOrder: 0,
  });
  const [confirmDeleteCardId, setConfirmDeleteCardId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showSuccess = (text: string) => {
    if (bannerTimerRef.current !== undefined) {
      window.clearTimeout(bannerTimerRef.current);
    }
    setStatusBanner({ type: 'success', text });
    bannerTimerRef.current = window.setTimeout(() => setStatusBanner(null), 4000);
  };

  const showError = (err: unknown) => {
    if (bannerTimerRef.current !== undefined) {
      window.clearTimeout(bannerTimerRef.current);
    }
    let msg = err instanceof Error ? err.message : 'İşlem sırasında bir hata oluştu.';
    const rawCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';

    if (rawCode === 'auth/popup-closed-by-user' || rawCode === 'auth/cancelled-popup-request') {
      msg = 'Google giriş penceresi kapatıldı. Giriş yapmak için tekrar deneyin.';
    } else if (rawCode === 'auth/popup-blocked') {
      msg = 'Tarayıcı açılır pencereyi engelledi. Lütfen bu site için açılır pencerelere izin verin.';
    } else if (rawCode === 'auth/unauthorized-domain') {
      msg =
        'Bu alan adı Firebase Authentication yetkili alan adları listesinde bulunmuyor. Firebase Console → Authentication → Settings → Authorized domains bölümüne mevcut alan adını ekleyin.';
    } else if (rawCode === 'auth/network-request-failed') {
      msg = 'Ağ bağlantısı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.';
    } else {
      try {
        const parsed = JSON.parse(msg);
        if (parsed?.error) {
          const rawErr = String(parsed.error);
          const lowerErr = rawErr.toLowerCase();
          if (
            lowerErr.includes('quota') ||
            lowerErr.includes('resource_exhausted') ||
            lowerErr.includes('resource-exhausted')
          ) {
            msg =
              'Firebase Firestore günlük ücretsiz okuma/yazma kotası doldu. Kota yarın otomatik olarak sıfırlanacaktır veya Firebase Console üzerinden plan yükseltilebilir.';
          } else if (
            lowerErr.includes('permission') ||
            lowerErr.includes('insufficient')
          ) {
            const signedEmail = parsed?.authInfo?.email
              ? String(parsed.authInfo.email).trim().toLowerCase()
              : '';
            const isVerified = parsed?.authInfo?.emailVerified === true;

            if (!signedEmail) {
              msg = 'Oturum doğrulanamadı. Lütfen Google hesabınızla yeniden yönetici girişi yapın.';
            } else if (signedEmail !== PRIMARY_ADMIN_EMAIL || !isVerified) {
              msg = `Yetki hatası: Aktif hesap (${parsed.authInfo.email}) doğrulanmış yönetici (${PRIMARY_ADMIN_EMAIL}) değil.`;
            } else {
              const target = [parsed.operationType, parsed.path].filter(Boolean).join(' · ');
              msg = `Veritabanı kuralı bu işlemi reddetti${target ? ` (${target})` : ''}. Lütfen girilen metin uzunluklarını ve görsel boyutlarını kontrol edip tekrar deneyin.`;
            }
          } else {
            msg = rawErr;
          }
        }
      } catch {
        // Plain error string
      }
    }
    setStatusBanner({ type: 'error', text: msg });
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setStatusBanner(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const userEmail = cred.user.email?.trim().toLowerCase();
      if (userEmail !== PRIMARY_ADMIN_EMAIL || !cred.user.emailVerified) {
        await signOut(auth);
        setStatusBanner({
          type: 'error',
          text: `Yetkisiz hesap: Yönetim paneline yalnızca doğrulanmış site sahibi (${PRIMARY_ADMIN_EMAIL}) giriş yapabilir.`,
        });
        return;
      }
      await cred.user.getIdToken(true);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut(auth);
      showSuccess('Oturum kapatıldı.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setSiteDraft((prev) => ({ ...prev, heroImageUrl: dataUrl }));
      showSuccess('Kapak görseli sıkıştırılıp hazırlandı. Kaydet butonuna basmayı unutmayın.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAboutImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 640, 160000);
      setSiteDraft((prev) => ({ ...prev, aboutImageUrl: dataUrl }));
      showSuccess('Hakkımda fotoğrafı hazırlandı. Kaydet butonuna basarak yayınlayın.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleProjectImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setProjectDraft((prev) => ({ ...prev, imageUrl: dataUrl }));
      showSuccess('Proje görseli yüklendi.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await savePortfolioSite(siteDraft);
      showSuccess('Profil ve vitrin bilgileri Firestore üzerinde güncellendi.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await savePortfolioTheme(
        {
          accentColor: siteDraft.accentColor,
          bgColor: siteDraft.bgColor,
          textColor: siteDraft.textColor,
          fontFamily: siteDraft.fontFamily,
        },
        siteDraft
      );
      showSuccess('Tema renkleri ve yazı tipi güncellendi.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const startNewProject = () => {
    const nextOrder =
      projects.length > 0 ? Math.max(...projects.map((p) => p.sortOrder)) + 1 : 0;
    setEditingProjectId('new');
    setProjectDraft({ ...EMPTY_PROJECT, sortOrder: nextOrder });
    setDeliverablesText('Strateji, Tasarım, Geliştirme');
    setDeliverablesEnText('Strategy, Design, Development');
  };

  const startEditProject = (p: ProjectItem) => {
    setEditingProjectId(p.id);
    setProjectDraft({
      title: p.title,
      titleEn: p.titleEn || '',
      category: p.category,
      categoryEn: p.categoryEn || '',
      year: p.year,
      client: p.client,
      role: p.role,
      roleEn: p.roleEn || '',
      summary: p.summary,
      summaryEn: p.summaryEn || '',
      description: p.description,
      descriptionEn: p.descriptionEn || '',
      imageUrl: p.imageUrl,
      liveUrl: p.liveUrl || '',
      deliverables: p.deliverables || [],
      deliverablesEn: p.deliverablesEn || [],
      featured: p.featured,
      published: p.published,
      sortOrder: p.sortOrder,
    });
    setDeliverablesText((p.deliverables || []).join(', '));
    setDeliverablesEnText((p.deliverablesEn || []).join(', '));
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const parsedDeliverables = deliverablesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, BLUEPRINT_LIMITS.maxDeliverables);
    const parsedDeliverablesEn = deliverablesEnText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, BLUEPRINT_LIMITS.maxDeliverables);

    try {
      if (editingProjectId === 'new') {
        await createProject({
          ...projectDraft,
          deliverables: parsedDeliverables,
          deliverablesEn: parsedDeliverablesEn,
        });
        showSuccess('Yeni proje eklendi ve yayınlandı.');
      } else if (editingProjectId) {
        await updateProject(editingProjectId, {
          ...projectDraft,
          deliverables: parsedDeliverables,
          deliverablesEn: parsedDeliverablesEn,
        });
        showSuccess('Proje güncellendi.');
      }
      setEditingProjectId(null);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleProjectPublish = async (p: ProjectItem) => {
    setBusy(true);
    try {
      await updateProject(p.id, { ...p, published: !p.published });
      showSuccess(p.published ? 'Proje taslağa alındı.' : 'Proje yayına alındı.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleProjectFeatured = async (p: ProjectItem) => {
    setBusy(true);
    try {
      await updateProject(p.id, { ...p, featured: !p.featured });
      showSuccess(p.featured ? 'Öne çıkarma kaldırıldı.' : 'Proje öne çıkarıldı.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveProject = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= projects.length) return;
    setBusy(true);
    try {
      await swapProjectOrder(projects[index], projects[target]);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setBusy(true);
    try {
      await deleteProject(id);
      setConfirmDeleteId(null);
      showSuccess('Proje kalıcı olarak silindi.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingServiceId === 'new') {
        await createService(serviceDraft);
        showSuccess('Yeni yetenek/hizmet eklendi.');
      } else if (editingServiceId) {
        await updateService(editingServiceId, serviceDraft);
        showSuccess('Hizmet güncellendi.');
      }
      setEditingServiceId(null);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingExpId === 'new') {
        await createExperience(expDraft);
        showSuccess('Yeni deneyim eklendi.');
      } else if (editingExpId) {
        await updateExperience(editingExpId, expDraft);
        showSuccess('Deneyim güncellendi.');
      }
      setEditingExpId(null);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      site,
      projects,
      businessCards,
      gallery,
      services,
      experiences,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `portfolyo-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showSuccess('Portfolyo JSON yedeği indirildi.');
  };

  const handleResetDefaults = async () => {
    setBusy(true);
    try {
      await resetPortfolioToDefaults();
      setConfirmReset(false);
      showSuccess('Portfolyo verileri başlangıç şablonuna sıfırlandı.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMultiGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setBusy(true);
    let uploadedCount = 0;
    let nextOrder =
      gallery.length > 0 ? Math.max(...gallery.map((g) => g.sortOrder)) + 1 : 0;

    try {
      for (const file of files) {
        const dataUrl = await compressImageFileToDataUrl(file);
        await createGalleryPhoto({
          title: '',
          titleEn: '',
          imageUrl: dataUrl,
          published: true,
          sortOrder: nextOrder,
        });
        nextOrder += 1;
        uploadedCount += 1;
      }
      showSuccess(`${uploadedCount} fotoğraf galeriye eklendi ve sitede yayına alındı.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSinglePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setPhotoDraft((prev) => ({ ...prev, imageUrl: dataUrl }));
      showSuccess('Fotoğraf hazırlandı. Kaydet butonuna basarak yayınlayın.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGalleryPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingPhotoId === 'new') {
        await createGalleryPhoto(photoDraft);
        showSuccess('Fotoğraf galeriye eklendi.');
      } else if (editingPhotoId) {
        await updateGalleryPhoto(editingPhotoId, photoDraft);
        showSuccess('Galeri fotoğrafı güncellendi.');
      }
      setEditingPhotoId(null);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleGalleryPublish = async (g: GalleryPhoto) => {
    setBusy(true);
    try {
      await updateGalleryPhoto(g.id, { ...g, published: !g.published });
      showSuccess(g.published ? 'Fotoğraf gizlendi.' : 'Fotoğraf yayına alındı.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveGallery = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= gallery.length) return;
    setBusy(true);
    try {
      await swapGalleryOrder(gallery[index], gallery[target]);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGalleryPhoto = async (id: string) => {
    setBusy(true);
    try {
      await deleteGalleryPhoto(id);
      setConfirmDeletePhotoId(null);
      showSuccess('Fotoğraf galeriden silindi.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  // Business card handlers
  const handleCardImageUpload = async (
    side: 'front' | 'back',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1200, 220000);
      setCardDraft((prev) => ({
        ...prev,
        ...(side === 'front' ? { frontImageUrl: dataUrl } : { backImageUrl: dataUrl }),
      }));
      showSuccess(
        side === 'front'
          ? 'Kartvizit ön yüz görseli yüklendi.'
          : 'Kartvizit arka yüz görseli yüklendi.'
      );
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardDraft.frontImageUrl.trim() || !cardDraft.backImageUrl.trim()) {
      showError(new Error('Lütfen hem ön yüz hem de arka yüz görselini yükleyin.'));
      return;
    }
    setBusy(true);
    try {
      if (editingCardId === 'new') {
        await createBusinessCard(cardDraft);
        showSuccess('Kartvizit portfolyoya eklendi ve yayına alındı.');
      } else if (editingCardId) {
        await updateBusinessCard(editingCardId, cardDraft);
        showSuccess('Kartvizit güncellendi.');
      }
      setEditingCardId(null);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCardPublish = async (card: BusinessCardItem) => {
    setBusy(true);
    try {
      await updateBusinessCard(card.id, { ...card, published: !card.published });
      showSuccess(card.published ? 'Kartvizit gizlendi.' : 'Kartvizit yayına alındı.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveCard = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= businessCards.length) return;
    setBusy(true);
    try {
      await swapBusinessCardOrder(businessCards[index], businessCards[target]);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    setBusy(true);
    try {
      await deleteBusinessCard(id);
      setConfirmDeleteCardId(null);
      showSuccess('Kartvizit silindi.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/75 backdrop-blur-sm flex items-center justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Portfolyo Yönetim Stüdyosu"
    >
      <div
        className="w-full max-w-4xl h-full bg-[#FAFAFA] text-zinc-900 border-l border-zinc-200 flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-white border-b border-zinc-200 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-display font-semibold tracking-tight text-zinc-900 truncate">
              Yönetim Stüdyosu
            </h2>
            <p className="text-xs text-zinc-500 truncate">
              {isAdmin && user?.email
                ? `Yetkili oturum: ${user.email}`
                : 'Canlı içerik ve proje düzenleme paneli'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çıkış Yap</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Paneli kapat"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>Kapat</span>
            </button>
          </div>
        </div>

        {/* Auth Gate or Studio Workspace */}
        {authLoading ? (
          <div className="flex-1 flex items-center justify-center p-8 text-sm text-zinc-500">
            Oturum durumu doğrulanıyor...
          </div>
        ) : !user ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-mono text-zinc-500">Firebase Authentication</p>
                <h3 className="text-2xl font-display font-semibold tracking-tight text-zinc-900">
                  Yönetici Girişi Yapın
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Portfolyonuzdaki projeleri, profil metinlerini, görselleri ve gelen iletişim
                  mesajlarını istediğiniz zaman güncellemek için yetkili Google hesabınızla giriş
                  yapın.
                </p>
              </div>
              {statusBanner && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {statusBanner.text}
                </div>
              )}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                style={{
                  backgroundColor: site.accentColor,
                  color: getContrastTextForHex(site.accentColor),
                }}
                className="w-full py-2.5 px-4 text-sm font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Bağlanıyor...' : 'Google ile Yönetici Girişi'}
              </button>
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-mono text-rose-600">Erişim Kısıtlı</p>
                <h3 className="text-xl font-display font-semibold text-zinc-900">
                  Bu hesap yönetici yetkisine sahip değil
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Şu anda <span className="font-medium text-zinc-900">{user.email}</span> hesabıyla
                  giriş yaptınız. Portfolyo içeriğini yalnızca yetkili yönetici hesabı düzenleyebilir.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="px-4 py-2 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Farklı Hesap Seç
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  Çıkış Yap
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-6 py-3 bg-white border-b border-zinc-200 flex items-center gap-2 overflow-x-auto shrink-0">
              <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                {(
                  [
                    { id: 'profile', label: 'Profil & Vitrin' },
                    { id: 'theme', label: 'Tema & Font' },
                    { id: 'projects', label: `Projeler (${projects.length})` },
                    { id: 'cards', label: `Kartvizitler (${businessCards.length})` },
                    { id: 'gallery', label: `Galeri (${gallery.length})` },
                    { id: 'career', label: 'Yetenek & Deneyim' },
                    {
                      id: 'inbox',
                      label: unreadCount > 0 ? `Mesajlar (${unreadCount} yeni)` : `Mesajlar (${messages.length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Feedback */}
            {statusBanner && (
              <div
                className={`mx-6 mt-4 px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 shrink-0 ${
                  statusBanner.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <span>{statusBanner.text}</span>
                <button
                  type="button"
                  onClick={() => setStatusBanner(null)}
                  className="text-current opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Main Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* TAB 1: PROFILE & HERO */}
              {activeTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-8">
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                    <h3 className="text-base font-display font-semibold text-zinc-900">
                      Kimlik ve Üst Alan (Hero)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Üst Menü Marka Adı
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={BLUEPRINT_LIMITS.brandName.max}
                          value={siteDraft.brandName}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, brandName: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Tam Adınız / Stüdyo Adı
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={BLUEPRINT_LIMITS.fullName.max}
                          value={siteDraft.fullName}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, fullName: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Unvan / Uzmanlık Alanı (TR)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={BLUEPRINT_LIMITS.roleTitle.max}
                          value={siteDraft.roleTitle}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, roleTitle: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Unvan / Uzmanlık Alanı (EN — İsteğe bağlı)
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.roleTitle.max}
                          value={siteDraft.roleTitleEn || ''}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, roleTitleEn: e.target.value })
                          }
                          placeholder="Creative Director & Digital Product Designer"
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Konum (TR)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={BLUEPRINT_LIMITS.location.max}
                          value={siteDraft.location}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, location: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Konum (EN — İsteğe bağlı)
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.location.max}
                          value={siteDraft.locationEn || ''}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, locationEn: e.target.value })
                          }
                          placeholder="Istanbul · Worldwide"
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Müsaitlik Notu (TR)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={BLUEPRINT_LIMITS.availabilityText.max}
                          value={siteDraft.availabilityText}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, availabilityText: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Müsaitlik Notu (EN — İsteğe bağlı)
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.availabilityText.max}
                          value={siteDraft.availabilityTextEn || ''}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, availabilityTextEn: e.target.value })
                          }
                          placeholder="Available for Q2 2026 commissions"
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Ana Vitrin Başlığı (TR)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={BLUEPRINT_LIMITS.heroHeadline.max}
                          value={siteDraft.heroHeadline}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, heroHeadline: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Ana Vitrin Başlığı (EN — İsteğe bağlı)
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.heroHeadline.max}
                          value={siteDraft.heroHeadlineEn || ''}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, heroHeadlineEn: e.target.value })
                          }
                          placeholder="Designing clear digital systems and enduring brand worlds."
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Giriş Açıklaması (TR)
                        </label>
                        <textarea
                          rows={3}
                          required
                          maxLength={BLUEPRINT_LIMITS.heroLead.max}
                          value={siteDraft.heroLead}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, heroLead: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Giriş Açıklaması (EN — İsteğe bağlı)
                        </label>
                        <textarea
                          rows={3}
                          maxLength={BLUEPRINT_LIMITS.heroLead.max}
                          value={siteDraft.heroLeadEn || ''}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, heroLeadEn: e.target.value })
                          }
                          placeholder="English intro paragraph..."
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Hakkımda Metni (TR)
                        </label>
                        <textarea
                          rows={4}
                          required
                          maxLength={BLUEPRINT_LIMITS.aboutText.max}
                          value={siteDraft.aboutText}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, aboutText: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Hakkımda Metni (EN — İsteğe bağlı)
                        </label>
                        <textarea
                          rows={4}
                          maxLength={BLUEPRINT_LIMITS.aboutText.max}
                          value={siteDraft.aboutTextEn || ''}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, aboutTextEn: e.target.value })
                          }
                          placeholder="English bio text..."
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    {/* About Portrait Image URL or Upload */}
                    <div className="space-y-2 pt-1">
                      <label className="block text-xs font-medium text-zinc-600">
                        Hakkımda Fotoğrafı (Altında buton rengiyle boya akma efekti görünür)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                        <div
                          style={{ borderColor: siteDraft.accentColor }}
                          className="w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 bg-zinc-100 flex items-center justify-center"
                        >
                          {siteDraft.aboutImageUrl ? (
                            <SafeImage
                              src={siteDraft.aboutImageUrl}
                              alt="Hakkımda Fotoğrafı Önizleme"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[11px] text-zinc-400">Yok</span>
                          )}
                        </div>
                        <div className="flex-1 w-full space-y-2">
                          <input
                            type="text"
                            value={siteDraft.aboutImageUrl || ''}
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, aboutImageUrl: e.target.value })
                            }
                            placeholder="https://... veya bilgisayarınızdan portre fotoğrafı yükleyin"
                            className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {siteDraft.aboutImageUrl
                                  ? 'Fotoğrafı Değiştir'
                                  : 'Hakkımda Fotoğrafı Yükle'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleAboutImageUpload}
                                className="hidden"
                              />
                            </label>
                            {siteDraft.aboutImageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSiteDraft({ ...siteDraft, aboutImageUrl: '' })
                                }
                                className="px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer transition-colors"
                              >
                                Fotoğrafı Kaldır
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Hero Image URL or Upload */}
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-zinc-600">
                        Kapak Görseli (URL veya Dosya Yükle)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                        <div className="w-28 h-20 rounded-lg overflow-hidden border border-zinc-200 shrink-0 bg-zinc-100">
                          <SafeImage
                            src={siteDraft.heroImageUrl}
                            alt="Kapak Önizleme"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 w-full space-y-2">
                          <input
                            type="text"
                            value={siteDraft.heroImageUrl}
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, heroImageUrl: e.target.value })
                            }
                            placeholder="https://... veya bilgisayarınızdan yükleyin"
                            className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                          />
                          <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Bilgisayardan Fotoğraf Yükle</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleHeroImageUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                    <h3 className="text-base font-display font-semibold text-zinc-900">
                      Öne Çıkan Metrikler
                    </h3>

                    <div className="space-y-3">
                      <label className="block text-xs font-medium text-zinc-600">
                        4’lü Metrik Şeridi
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {siteDraft.metrics.map((metric, idx) => (
                          <div
                            key={idx}
                            className="space-y-2 p-2.5 border border-zinc-200 rounded-lg bg-zinc-50"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={BLUEPRINT_LIMITS.metricValue.max}
                                value={metric.value}
                                onChange={(e) => {
                                  const next = [...siteDraft.metrics];
                                  next[idx] = { ...next[idx], value: e.target.value };
                                  setSiteDraft({ ...siteDraft, metrics: next });
                                }}
                                placeholder="42+"
                                className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-md"
                              />
                              <input
                                type="text"
                                maxLength={BLUEPRINT_LIMITS.metricLabel.max}
                                value={metric.label}
                                onChange={(e) => {
                                  const next = [...siteDraft.metrics];
                                  next[idx] = { ...next[idx], label: e.target.value };
                                  setSiteDraft({ ...siteDraft, metrics: next });
                                }}
                                placeholder="Etiket (TR)"
                                className="flex-1 px-2.5 py-1.5 text-sm bg-white border border-zinc-200 rounded-md"
                              />
                            </div>
                            <input
                              type="text"
                              maxLength={BLUEPRINT_LIMITS.metricLabel.max}
                              value={metric.labelEn || ''}
                              onChange={(e) => {
                                const next = [...siteDraft.metrics];
                                next[idx] = { ...next[idx], labelEn: e.target.value };
                                setSiteDraft({ ...siteDraft, metrics: next });
                              }}
                              placeholder="English label (EN — optional)"
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Contact & Socials */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-display font-semibold text-zinc-900">
                      İletişim ve Sosyal Bağlantılar
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          İletişim E-posta Adresi
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={BLUEPRINT_LIMITS.contactEmail.max}
                          value={siteDraft.contactEmail}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, contactEmail: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          GitHub URL
                        </label>
                        <input
                          type="url"
                          maxLength={BLUEPRINT_LIMITS.socialUrl.max}
                          value={siteDraft.socialGithub}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, socialGithub: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          LinkedIn URL
                        </label>
                        <input
                          type="url"
                          maxLength={BLUEPRINT_LIMITS.socialUrl.max}
                          value={siteDraft.socialLinkedin}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, socialLinkedin: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Behance / Dribbble URL
                        </label>
                        <input
                          type="url"
                          maxLength={BLUEPRINT_LIMITS.socialUrl.max}
                          value={siteDraft.socialBehance}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, socialBehance: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                          Instagram URL
                        </label>
                        <input
                          type="url"
                          maxLength={BLUEPRINT_LIMITS.socialUrl.max}
                          value={siteDraft.socialInstagram}
                          onChange={(e) =>
                            setSiteDraft({ ...siteDraft, socialInstagram: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      style={{
                        backgroundColor: HEX_COLOR_REGEX.test(siteDraft.accentColor)
                          ? siteDraft.accentColor
                          : '#3B82F6',
                        color: getContrastTextForHex(siteDraft.accentColor),
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>{busy ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: THEME & TYPOGRAPHY */}
              {activeTab === 'theme' && (
                <form onSubmit={handleSaveTheme} className="space-y-8">
                  {/* Live Theme Preview Box */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-base font-display font-semibold text-zinc-900">
                        Canlı Tema ve Font Önizlemesi
                      </h3>
                      <span className="text-xs text-zinc-500">
                        Kaydettiğinizde tüm site anında güncellenir
                      </span>
                    </div>

                    <div
                      className="rounded-xl p-6 border transition-colors"
                      style={{
                        backgroundColor: HEX_COLOR_REGEX.test(siteDraft.bgColor)
                          ? siteDraft.bgColor
                          : '#050505',
                        color: HEX_COLOR_REGEX.test(siteDraft.textColor)
                          ? siteDraft.textColor
                          : '#F4F4F5',
                        borderColor: 'rgba(128,128,128,0.25)',
                        fontFamily: getFontPreset(siteDraft.fontFamily).bodyFont,
                      }}
                    >
                      <p className="text-xs opacity-65 mb-2">
                        {siteDraft.roleTitle} · {siteDraft.location}
                      </p>
                      <h4
                        className="text-xl md:text-2xl font-semibold tracking-tight mb-2"
                        style={{ fontFamily: getFontPreset(siteDraft.fontFamily).displayFont }}
                      >
                        {siteDraft.heroHeadline}
                      </h4>
                      <p className="text-sm opacity-75 mb-4 max-w-xl">{siteDraft.heroLead}</p>
                      <span
                        className="inline-flex items-center px-4 py-2 text-xs font-medium rounded-lg"
                        style={{
                          backgroundColor: HEX_COLOR_REGEX.test(siteDraft.accentColor)
                            ? siteDraft.accentColor
                            : '#3B82F6',
                          color: getContrastTextForHex(siteDraft.accentColor),
                        }}
                      >
                        Örnek Buton Görünümü
                      </span>
                    </div>
                  </div>

                  {/* Theme Presets */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-display font-semibold text-zinc-900">
                      Hazır Temalar
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {THEME_PRESETS.map((preset) => {
                        const isSelected =
                          siteDraft.bgColor?.toUpperCase() === preset.bgColor.toUpperCase() &&
                          siteDraft.textColor?.toUpperCase() === preset.textColor.toUpperCase() &&
                          siteDraft.accentColor?.toUpperCase() === preset.accentColor.toUpperCase();
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              setSiteDraft({
                                ...siteDraft,
                                bgColor: preset.bgColor,
                                textColor: preset.textColor,
                                accentColor: preset.accentColor,
                              })
                            }
                            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                                : 'border-zinc-200 bg-white hover:border-zinc-400'
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-2.5">
                              <span
                                className="w-6 h-6 rounded-md border border-zinc-300 shrink-0"
                                style={{ backgroundColor: preset.bgColor }}
                                title="Arka plan"
                              />
                              <span
                                className="w-6 h-6 rounded-md border border-zinc-300 shrink-0"
                                style={{ backgroundColor: preset.textColor }}
                                title="Yazı rengi"
                              />
                              <span
                                className="w-6 h-6 rounded-md border border-zinc-300 shrink-0"
                                style={{ backgroundColor: preset.accentColor }}
                                title="Vurgu rengi"
                              />
                            </div>
                            <p className="text-sm font-semibold text-zinc-900">{preset.name}</p>
                            <p className="text-xs text-zinc-500 mt-0.5 leading-snug">
                              {preset.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full Custom Color Pickers */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                    <div>
                      <h3 className="text-base font-display font-semibold text-zinc-900">
                        Özgür Renk Seçimi (Tüm Renkler)
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Arka plan, yazı ve buton rengi için paletten istediğiniz herhangi bir rengi
                        seçebilir veya Hex kodu girebilirsiniz.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Background Color */}
                      <div className="p-4 border border-zinc-200 rounded-xl space-y-2.5 bg-zinc-50">
                        <label className="block text-xs font-medium text-zinc-700">
                          Arka Plan Rengi
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            aria-label="Arka plan rengi seç"
                            value={
                              HEX_COLOR_REGEX.test(siteDraft.bgColor) ? siteDraft.bgColor : '#050505'
                            }
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, bgColor: e.target.value })
                            }
                            className="w-11 h-10 p-0.5 border border-zinc-300 rounded-lg cursor-pointer bg-white shrink-0"
                          />
                          <input
                            type="text"
                            maxLength={7}
                            value={siteDraft.bgColor}
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, bgColor: e.target.value })
                            }
                            placeholder="#050505"
                            className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      {/* Text Color */}
                      <div className="p-4 border border-zinc-200 rounded-xl space-y-2.5 bg-zinc-50">
                        <label className="block text-xs font-medium text-zinc-700">
                          Yazı Rengi
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            aria-label="Yazı rengi seç"
                            value={
                              HEX_COLOR_REGEX.test(siteDraft.textColor)
                                ? siteDraft.textColor
                                : '#F4F4F5'
                            }
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, textColor: e.target.value })
                            }
                            className="w-11 h-10 p-0.5 border border-zinc-300 rounded-lg cursor-pointer bg-white shrink-0"
                          />
                          <input
                            type="text"
                            maxLength={7}
                            value={siteDraft.textColor}
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, textColor: e.target.value })
                            }
                            placeholder="#F4F4F5"
                            className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      {/* Accent Color */}
                      <div className="p-4 border border-zinc-200 rounded-xl space-y-2.5 bg-zinc-50">
                        <label className="block text-xs font-medium text-zinc-700">
                          Vurgu / Buton Rengi
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            aria-label="Vurgu rengi seç"
                            value={
                              HEX_COLOR_REGEX.test(siteDraft.accentColor)
                                ? siteDraft.accentColor
                                : '#3B82F6'
                            }
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, accentColor: e.target.value })
                            }
                            className="w-11 h-10 p-0.5 border border-zinc-300 rounded-lg cursor-pointer bg-white shrink-0"
                          />
                          <input
                            type="text"
                            maxLength={7}
                            value={siteDraft.accentColor}
                            onChange={(e) =>
                              setSiteDraft({ ...siteDraft, accentColor: e.target.value })
                            }
                            placeholder="#3B82F6"
                            className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Font Pairings */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-display font-semibold text-zinc-900">
                      Yazı Tipi (Font) Seçimi
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {FONT_PRESETS.map((font) => {
                        const active = (siteDraft.fontFamily || 'bricolage') === font.id;
                        return (
                          <button
                            key={font.id}
                            type="button"
                            onClick={() => setSiteDraft({ ...siteDraft, fontFamily: font.id })}
                            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                              active
                                ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                                : 'border-zinc-200 bg-white hover:border-zinc-400'
                            }`}
                          >
                            <p className="text-[11px] text-zinc-500 mb-1">{font.styleNote}</p>
                            <p
                              className="text-lg font-semibold text-zinc-900"
                              style={{ fontFamily: font.displayFont }}
                            >
                              {font.name}
                            </p>
                            <p
                              className="text-xs text-zinc-600 mt-1"
                              style={{ fontFamily: font.bodyFont }}
                            >
                              Örnek gövde metni görünümü.
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      style={{
                        backgroundColor: HEX_COLOR_REGEX.test(siteDraft.accentColor)
                          ? siteDraft.accentColor
                          : '#3B82F6',
                        color: getContrastTextForHex(siteDraft.accentColor),
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>{busy ? 'Kaydediliyor...' : 'Tema ve Fontu Kaydet'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: PROJECTS */}
              {activeTab === 'projects' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-display font-semibold text-zinc-900">
                        Proje Vitrini
                      </h3>
                      <p className="text-xs text-zinc-500">
                        Yeni çalışma ekleyin, sıralamayı değiştirin veya taslağa alın.
                      </p>
                    </div>
                    {!editingProjectId && (
                      <button
                        type="button"
                        onClick={startNewProject}
                        style={{
                          backgroundColor: site.accentColor,
                          color: getContrastTextForHex(site.accentColor),
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Yeni Proje Ekle</span>
                      </button>
                    )}
                  </div>

                  {editingProjectId ? (
                    <form
                      onSubmit={handleSaveProject}
                      className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5"
                    >
                      <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
                        <h4 className="text-base font-display font-semibold text-zinc-900">
                          {editingProjectId === 'new' ? 'Yeni Proje Oluştur' : 'Projeyi Düzenle'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setEditingProjectId(null)}
                          className="text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Proje Başlığı (TR)
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.projectTitle.max}
                            value={projectDraft.title}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, title: e.target.value })
                            }
                            placeholder="Örn: Horizon — Finansal Tasarım Sistemi"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Proje Başlığı (EN — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.projectTitle.max}
                            value={projectDraft.titleEn || ''}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, titleEn: e.target.value })
                            }
                            placeholder="e.g. Horizon — Financial Design System"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Kategori (TR)
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.projectCategory.max}
                            value={projectDraft.category}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, category: e.target.value })
                            }
                            placeholder="Marka Kimliği, Web & Ürün..."
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Kategori (EN — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.projectCategory.max}
                            value={projectDraft.categoryEn || ''}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, categoryEn: e.target.value })
                            }
                            placeholder="Brand Identity, Web & Product..."
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Yıl
                          </label>
                          <input
                            type="text"
                            required
                            minLength={4}
                            maxLength={BLUEPRINT_LIMITS.projectYear.max}
                            value={projectDraft.year}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, year: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Müşteri / Kurum
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.projectClient.max}
                            value={projectDraft.client}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, client: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Rolünüz (TR)
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.projectRole.max}
                            value={projectDraft.role}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, role: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Rolünüz (EN — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.projectRole.max}
                            value={projectDraft.roleEn || ''}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, roleEn: e.target.value })
                            }
                            placeholder="Lead Product Designer"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Kart Özeti (TR — 1–2 cümle)
                          </label>
                          <textarea
                            rows={2}
                            required
                            maxLength={BLUEPRINT_LIMITS.projectSummary.max}
                            value={projectDraft.summary}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, summary: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Kart Özeti (EN — İsteğe bağlı)
                          </label>
                          <textarea
                            rows={2}
                            maxLength={BLUEPRINT_LIMITS.projectSummary.max}
                            value={projectDraft.summaryEn || ''}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, summaryEn: e.target.value })
                            }
                            placeholder="English card summary..."
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Detaylı Vaka Hikayesi (TR)
                          </label>
                          <textarea
                            rows={5}
                            required
                            maxLength={BLUEPRINT_LIMITS.projectDescription.max}
                            value={projectDraft.description}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, description: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Detaylı Vaka Hikayesi (EN — İsteğe bağlı)
                          </label>
                          <textarea
                            rows={5}
                            maxLength={BLUEPRINT_LIMITS.projectDescription.max}
                            value={projectDraft.descriptionEn || ''}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, descriptionEn: e.target.value })
                            }
                            placeholder="English case study story..."
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Teslimatlar TR (virgülle ayırın)
                          </label>
                          <input
                            type="text"
                            value={deliverablesText}
                            onChange={(e) => setDeliverablesText(e.target.value)}
                            placeholder="Marka Stratejisi, UI Tasarımı"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Teslimatlar EN (virgülle — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            value={deliverablesEnText}
                            onChange={(e) => setDeliverablesEnText(e.target.value)}
                            placeholder="Brand Strategy, UI Design"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Canlı Proje Linki (opsiyonel)
                          </label>
                          <input
                            type="url"
                            maxLength={BLUEPRINT_LIMITS.projectLiveUrl.max}
                            value={projectDraft.liveUrl}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, liveUrl: e.target.value })
                            }
                            placeholder="https://..."
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      {/* Project Cover Image */}
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-zinc-600">
                          Proje Görseli
                        </label>
                        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                          <div className="w-28 h-20 rounded-lg overflow-hidden border border-zinc-200 shrink-0 bg-zinc-100">
                            <SafeImage
                              src={projectDraft.imageUrl}
                              alt="Proje önizleme"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 w-full space-y-2">
                            <input
                              type="text"
                              value={projectDraft.imageUrl}
                              onChange={(e) =>
                                setProjectDraft({ ...projectDraft, imageUrl: e.target.value })
                              }
                              placeholder="Görsel URL'si veya dosya yükleyin"
                              className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg"
                            />
                            <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Görsel Yükle</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleProjectImageUpload}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-6 pt-2">
                        <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={projectDraft.published}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, published: e.target.checked })
                            }
                            className="rounded border-zinc-300"
                          />
                          <span>Ziyaretçilere açık (Yayında)</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={projectDraft.featured}
                            onChange={(e) =>
                              setProjectDraft({ ...projectDraft, featured: e.target.checked })
                            }
                            className="rounded border-zinc-300"
                          />
                          <span>Geniş vitrin kartı (Öne Çıkan)</span>
                        </label>
                      </div>

                      <div className="flex justify-end gap-3 pt-2 border-t border-zinc-200">
                        <button
                          type="button"
                          onClick={() => setEditingProjectId(null)}
                          className="px-4 py-2 text-sm font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-100 cursor-pointer"
                        >
                          İptal
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          style={{
                            backgroundColor: site.accentColor,
                            color: getContrastTextForHex(site.accentColor),
                          }}
                          className="px-5 py-2 text-sm font-medium rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50"
                        >
                          {busy ? 'Kaydediliyor...' : 'Projeyi Kaydet'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-3">
                      {projects.map((p, idx) => (
                        <div
                          key={p.id}
                          className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-20 h-14 rounded-lg overflow-hidden border border-zinc-200 shrink-0 bg-zinc-100">
                              <SafeImage
                                src={p.imageUrl}
                                alt={p.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono tabular-nums">
                                <span>{p.category}</span>
                                <span aria-hidden="true">·</span>
                                <span>{p.year}</span>
                                <span aria-hidden="true">·</span>
                                <span className={p.published ? 'text-emerald-700' : 'text-amber-700'}>
                                  {p.published ? 'Yayında' : 'Taslak'}
                                </span>
                                {p.featured && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-zinc-900 font-medium">Öne Çıkan</span>
                                  </>
                                )}
                              </div>
                              <p className="text-sm font-semibold text-zinc-900 truncate mt-0.5">
                                {p.title}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveProject(idx, -1)}
                              disabled={idx === 0 || busy}
                              aria-label="Yukarı taşı"
                              className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveProject(idx, 1)}
                              disabled={idx === projects.length - 1 || busy}
                              aria-label="Aşağı taşı"
                              className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleProjectFeatured(p)}
                              disabled={busy}
                              title={p.featured ? 'Öne çıkarmayı kaldır' : 'Öne çıkar'}
                              className={`p-2 rounded-lg border border-zinc-200 cursor-pointer transition-colors ${
                                p.featured
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'text-zinc-500 hover:bg-zinc-100'
                              }`}
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleProjectPublish(p)}
                              disabled={busy}
                              title={p.published ? 'Taslağa al' : 'Yayınla'}
                              className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            >
                              {p.published ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditProject(p)}
                              className="p-2 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                              aria-label="Projeyi düzenle"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            {confirmDeleteId === p.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProject(p.id)}
                                  disabled={busy}
                                  className="px-2.5 py-1.5 text-xs font-medium bg-rose-600 text-white rounded-lg hover:bg-rose-700 cursor-pointer"
                                >
                                  Sil
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 text-xs text-zinc-600 hover:text-zinc-900 cursor-pointer"
                                >
                                  İptal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                aria-label="Projeyi sil"
                                className="p-2 rounded-lg border border-zinc-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PHOTO GALLERY */}
              {activeTab === 'gallery' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-display font-semibold text-zinc-900">
                        Fotoğraf Galerisi
                      </h3>
                      <p className="text-xs text-zinc-500">
                        Yüklediğiniz fotoğraflar sitede masaüstünde 3 sütun, mobilde 2 sütun olarak görünür.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        style={{
                          backgroundColor: site.accentColor,
                          color: getContrastTextForHex(site.accentColor),
                        }}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap ${
                          busy ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{busy ? 'Yükleniyor...' : 'Fotoğraf Yükle (Çoklu)'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={busy}
                          onChange={handleMultiGalleryUpload}
                          className="hidden"
                        />
                      </label>
                      {!editingPhotoId && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextOrder =
                              gallery.length > 0
                                ? Math.max(...gallery.map((g) => g.sortOrder)) + 1
                                : 0;
                            setEditingPhotoId('new');
                            setPhotoDraft({
                              title: '',
                              titleEn: '',
                              imageUrl: '',
                              published: true,
                              sortOrder: nextOrder,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>URL / Başlıklı Ekle</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {editingPhotoId && (
                    <form
                      onSubmit={handleSaveGalleryPhoto}
                      className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                        <h4 className="text-sm font-display font-semibold text-zinc-900">
                          {editingPhotoId === 'new' ? 'Galeriye Fotoğraf Ekle' : 'Fotoğrafı Düzenle'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setEditingPhotoId(null)}
                          className="text-xs text-zinc-500 hover:text-zinc-900 cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                        <div className="w-28 h-20 rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100 shrink-0">
                          <SafeImage
                            src={photoDraft.imageUrl}
                            alt={photoDraft.title || 'Önizleme'}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 w-full space-y-2.5">
                          <input
                            type="text"
                            required
                            value={photoDraft.imageUrl}
                            onChange={(e) =>
                              setPhotoDraft({ ...photoDraft, imageUrl: e.target.value })
                            }
                            placeholder="Görsel URL'si veya bilgisayardan seçin"
                            className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg"
                          />
                          <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Bilgisayardan Fotoğraf Seç</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleSinglePhotoFileUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Fotoğraf Başlığı / Not (TR — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.galleryTitle.max}
                            value={photoDraft.title}
                            onChange={(e) =>
                              setPhotoDraft({ ...photoDraft, title: e.target.value })
                            }
                            placeholder="Örn: Stüdyo Çekimi, İstanbul 2026"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Fotoğraf Başlığı (EN — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.galleryTitle.max}
                            value={photoDraft.titleEn}
                            onChange={(e) =>
                              setPhotoDraft({ ...photoDraft, titleEn: e.target.value })
                            }
                            placeholder="e.g. Studio Shoot, Istanbul 2026"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={photoDraft.published}
                            onChange={(e) =>
                              setPhotoDraft({ ...photoDraft, published: e.target.checked })
                            }
                            className="rounded border-zinc-300"
                          />
                          <span>Sitede görünür (Yayında)</span>
                        </label>
                        <button
                          type="submit"
                          disabled={busy}
                          style={{
                            backgroundColor: site.accentColor,
                            color: getContrastTextForHex(site.accentColor),
                          }}
                          className="px-5 py-2 text-xs font-medium rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50"
                        >
                          {busy ? 'Kaydediliyor...' : 'Fotoğrafı Kaydet'}
                        </button>
                      </div>
                    </form>
                  )}

                  {gallery.length === 0 ? (
                    <div className="bg-white border border-dashed border-zinc-300 rounded-2xl p-10 text-center space-y-2">
                      <p className="text-sm font-medium text-zinc-900">
                        Henüz galeri fotoğrafı yüklenmedi
                      </p>
                      <p className="text-xs text-zinc-500">
                        Yukarıdaki &ldquo;Fotoğraf Yükle (Çoklu)&rdquo; butonunu kullanarak tek seferde
                        bir veya birden fazla fotoğraf yükleyebilirsiniz.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {gallery.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col"
                        >
                          <div className="aspect-[4/3] bg-zinc-100 border-b border-zinc-200 overflow-hidden">
                            <SafeImage
                              src={photo.imageUrl}
                              alt={photo.title || `Galeri fotoğrafı ${idx + 1}`}
                              fallbackTitle={photo.title || 'Fotoğraf'}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-3 flex flex-col gap-2.5 flex-1 justify-between">
                            <div>
                              <p className="text-xs font-medium text-zinc-900 truncate">
                                {photo.title || 'Başlıksız fotoğraf'}
                              </p>
                              <p
                                className={`text-[11px] mt-0.5 ${
                                  photo.published ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {photo.published ? 'Yayında' : 'Gizli'}
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-100">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleMoveGallery(idx, -1)}
                                  disabled={idx === 0 || busy}
                                  aria-label="Sola taşı"
                                  className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveGallery(idx, 1)}
                                  disabled={idx === gallery.length - 1 || busy}
                                  aria-label="Sağa taşı"
                                  className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleToggleGalleryPublish(photo)}
                                  disabled={busy}
                                  title={photo.published ? 'Gizle' : 'Yayınla'}
                                  className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                                >
                                  {photo.published ? (
                                    <Eye className="w-3.5 h-3.5" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPhotoId(photo.id);
                                    setPhotoDraft({
                                      title: photo.title || '',
                                      titleEn: photo.titleEn || '',
                                      imageUrl: photo.imageUrl,
                                      published: photo.published,
                                      sortOrder: photo.sortOrder,
                                    });
                                  }}
                                  aria-label="Fotoğrafı düzenle"
                                  className="p-1.5 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                {confirmDeletePhotoId === photo.id ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGalleryPhoto(photo.id)}
                                    disabled={busy}
                                    className="px-2 py-1 text-[11px] font-medium bg-rose-600 text-white rounded-md hover:bg-rose-700 cursor-pointer"
                                  >
                                    Sil
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeletePhotoId(photo.id)}
                                    aria-label="Fotoğrafı sil"
                                    className="p-1.5 rounded-md border border-zinc-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: KARTVIZITLER (BUSINESS CARDS) */}
              {activeTab === 'cards' && (
                <div className="space-y-6">
                  <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-display font-semibold text-zinc-900">
                        Kartvizit Tasarımları ({businessCards.length})
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Ön yüz ve arka yüz görsellerini ayrı ayrı yükleyin; sitede yan yana
                        sergilensin. Dilediğiniz kadar kartvizit ekleyebilirsiniz.
                      </p>
                    </div>
                    {!editingCardId && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextOrder =
                            businessCards.length > 0
                              ? Math.max(...businessCards.map((c) => c.sortOrder)) + 1
                              : 0;
                          setEditingCardId('new');
                          setCardDraft({
                            title: '',
                            titleEn: '',
                            frontImageUrl: '',
                            backImageUrl: '',
                            published: true,
                            sortOrder: nextOrder,
                          });
                        }}
                        style={{
                          backgroundColor: site.accentColor,
                          color: getContrastTextForHex(site.accentColor),
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap self-start sm:self-auto"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Kartvizit Ekle</span>
                      </button>
                    )}
                  </div>

                  {editingCardId && (
                    <form
                      onSubmit={handleSaveCard}
                      className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5"
                    >
                      <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                        <h4 className="text-sm font-display font-semibold text-zinc-900">
                          {editingCardId === 'new' ? 'Yeni Kartvizit Ekle' : 'Kartviziti Düzenle'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setEditingCardId(null)}
                          className="text-xs text-zinc-500 hover:text-zinc-900 cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      </div>

                      {/* Separate Front & Back Upload Sections */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Ön Yüz */}
                        <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-zinc-900">
                              Ön Yüz Görseli *
                            </span>
                            <span className="text-[11px] font-mono text-zinc-500">16:10</span>
                          </div>
                          <div className="aspect-[16/10] rounded-lg overflow-hidden border border-zinc-200 bg-white flex items-center justify-center">
                            {cardDraft.frontImageUrl ? (
                              <SafeImage
                                src={cardDraft.frontImageUrl}
                                alt="Kartvizit ön yüz önizlemesi"
                                fallbackTitle="Ön Yüz"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-xs text-zinc-400">Ön yüz seçilmedi</span>
                            )}
                          </div>
                          <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Ön Yüz Yükle</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={busy}
                              onChange={(e) => handleCardImageUpload('front', e)}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            value={cardDraft.frontImageUrl}
                            onChange={(e) =>
                              setCardDraft({ ...cardDraft, frontImageUrl: e.target.value })
                            }
                            placeholder="veya Ön Yüz görsel URL'si yapıştırın"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>

                        {/* Arka Yüz */}
                        <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-zinc-900">
                              Arka Yüz Görseli *
                            </span>
                            <span className="text-[11px] font-mono text-zinc-500">16:10</span>
                          </div>
                          <div className="aspect-[16/10] rounded-lg overflow-hidden border border-zinc-200 bg-white flex items-center justify-center">
                            {cardDraft.backImageUrl ? (
                              <SafeImage
                                src={cardDraft.backImageUrl}
                                alt="Kartvizit arka yüz önizlemesi"
                                fallbackTitle="Arka Yüz"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-xs text-zinc-400">Arka yüz seçilmedi</span>
                            )}
                          </div>
                          <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Arka Yüz Yükle</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={busy}
                              onChange={(e) => handleCardImageUpload('back', e)}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            value={cardDraft.backImageUrl}
                            onChange={(e) =>
                              setCardDraft({ ...cardDraft, backImageUrl: e.target.value })
                            }
                            placeholder="veya Arka Yüz görsel URL'si yapıştırın"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Kartvizit Başlığı / Marka (TR — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.businessCardTitle.max}
                            value={cardDraft.title}
                            onChange={(e) => setCardDraft({ ...cardDraft, title: e.target.value })}
                            placeholder="Örn: Studio Vesper Kurumsal Kartvizit"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                            Kartvizit Başlığı (EN — İsteğe bağlı)
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.businessCardTitle.max}
                            value={cardDraft.titleEn}
                            onChange={(e) =>
                              setCardDraft({ ...cardDraft, titleEn: e.target.value })
                            }
                            placeholder="e.g. Studio Vesper Corporate Card"
                            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cardDraft.published}
                            onChange={(e) =>
                              setCardDraft({ ...cardDraft, published: e.target.checked })
                            }
                            className="rounded border-zinc-300"
                          />
                          <span>Sitede görünür (Yayında)</span>
                        </label>
                        <button
                          type="submit"
                          disabled={busy || !cardDraft.frontImageUrl || !cardDraft.backImageUrl}
                          style={{
                            backgroundColor: site.accentColor,
                            color: getContrastTextForHex(site.accentColor),
                          }}
                          className="px-6 py-2 text-xs font-medium rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50"
                        >
                          {busy
                            ? 'Kaydediliyor...'
                            : editingCardId === 'new'
                              ? 'Ekle'
                              : 'Güncelle'}
                        </button>
                      </div>
                    </form>
                  )}

                  {businessCards.length === 0 ? (
                    <div className="bg-white border border-dashed border-zinc-300 rounded-2xl p-10 text-center space-y-2">
                      <p className="text-sm font-medium text-zinc-900">
                        Henüz kartvizit eklenmedi
                      </p>
                      <p className="text-xs text-zinc-500">
                        Yukarıdaki &ldquo;Kartvizit Ekle&rdquo; butonuna tıklayıp ön ve arka yüz
                        görsellerini yükleyerek hemen sergileyebilirsiniz.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {businessCards.map((card, idx) => (
                        <div
                          key={card.id}
                          className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3"
                        >
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <div className="aspect-[16/10] rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100">
                                <SafeImage
                                  src={card.frontImageUrl}
                                  alt={`${card.title || `Kartvizit ${idx + 1}`} — Ön Yüz`}
                                  fallbackTitle="Ön Yüz"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <p className="text-[11px] font-mono text-zinc-500">Ön Yüz</p>
                            </div>
                            <div className="space-y-1">
                              <div className="aspect-[16/10] rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100">
                                <SafeImage
                                  src={card.backImageUrl}
                                  alt={`${card.title || `Kartvizit ${idx + 1}`} — Arka Yüz`}
                                  fallbackTitle="Arka Yüz"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <p className="text-[11px] font-mono text-zinc-500">Arka Yüz</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100">
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-zinc-900 truncate">
                                {card.title || `Kartvizit #${idx + 1}`}
                              </p>
                              <p
                                className={`text-[11px] ${
                                  card.published ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {card.published ? 'Yayında' : 'Gizli'}
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveCard(idx, -1)}
                                disabled={idx === 0 || busy}
                                aria-label="Yukarı taşı"
                                className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveCard(idx, 1)}
                                disabled={idx === businessCards.length - 1 || busy}
                                aria-label="Aşağı taşı"
                                className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleCardPublish(card)}
                                disabled={busy}
                                title={card.published ? 'Gizle' : 'Yayınla'}
                                className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                              >
                                {card.published ? (
                                  <Eye className="w-3.5 h-3.5" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCardId(card.id);
                                  setCardDraft({
                                    title: card.title || '',
                                    titleEn: card.titleEn || '',
                                    frontImageUrl: card.frontImageUrl,
                                    backImageUrl: card.backImageUrl,
                                    published: card.published,
                                    sortOrder: card.sortOrder,
                                  });
                                }}
                                aria-label="Kartviziti düzenle"
                                className="p-1.5 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteCardId === card.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCard(card.id)}
                                  disabled={busy}
                                  className="px-2 py-1 text-[11px] font-medium bg-rose-600 text-white rounded-md hover:bg-rose-700 cursor-pointer"
                                >
                                  Sil
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCardId(card.id)}
                                  aria-label="Kartviziti sil"
                                  className="p-1.5 rounded-md border border-zinc-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: SERVICES & EXPERIENCES */}
              {activeTab === 'career' && (
                <div className="space-y-8">
                  {/* Services Block */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-base font-display font-semibold text-zinc-900">
                        Yetenekler ve Hizmetler
                      </h3>
                      {!editingServiceId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingServiceId('new');
                            setServiceDraft({
                              title: '',
                              titleEn: '',
                              description: '',
                              descriptionEn: '',
                              deliverables: '',
                              deliverablesEn: '',
                              published: true,
                              sortOrder: services.length,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Hizmet Ekle</span>
                        </button>
                      )}
                    </div>

                    {editingServiceId ? (
                      <form onSubmit={handleSaveService} className="space-y-4 border-t border-zinc-200 pt-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.serviceTitle.max}
                            value={serviceDraft.title}
                            onChange={(e) =>
                              setServiceDraft({ ...serviceDraft, title: e.target.value })
                            }
                            placeholder="Hizmet başlığı (TR)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.serviceTitle.max}
                            value={serviceDraft.titleEn}
                            onChange={(e) =>
                              setServiceDraft({ ...serviceDraft, titleEn: e.target.value })
                            }
                            placeholder="Service title (EN — optional)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <textarea
                            rows={2}
                            required
                            maxLength={BLUEPRINT_LIMITS.serviceDescription.max}
                            value={serviceDraft.description}
                            onChange={(e) =>
                              setServiceDraft({ ...serviceDraft, description: e.target.value })
                            }
                            placeholder="Kısa açıklama (TR)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                          <textarea
                            rows={2}
                            maxLength={BLUEPRINT_LIMITS.serviceDescription.max}
                            value={serviceDraft.descriptionEn}
                            onChange={(e) =>
                              setServiceDraft({ ...serviceDraft, descriptionEn: e.target.value })
                            }
                            placeholder="Short description (EN — optional)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.serviceDeliverables.max}
                            value={serviceDraft.deliverables}
                            onChange={(e) =>
                              setServiceDraft({ ...serviceDraft, deliverables: e.target.value })
                            }
                            placeholder="Strateji · UI Tasarımı · Sistem (TR)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.serviceDeliverables.max}
                            value={serviceDraft.deliverablesEn}
                            onChange={(e) =>
                              setServiceDraft({ ...serviceDraft, deliverablesEn: e.target.value })
                            }
                            placeholder="Strategy · UI Design · Systems (EN — optional)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingServiceId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                          >
                            Vazgeç
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            style={{
                              backgroundColor: site.accentColor,
                              color: getContrastTextForHex(site.accentColor),
                            }}
                            className="px-4 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
                          >
                            Kaydet
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="divide-y divide-zinc-200">
                        {services.map((srv) => (
                          <div key={srv.id} className="py-3 flex items-start justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-zinc-900">{srv.title}</p>
                              <p className="text-xs text-zinc-600 mt-0.5">{srv.description}</p>
                              <p className="text-xs text-zinc-400 mt-1">{srv.deliverables}</p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingServiceId(srv.id);
                                  setServiceDraft({
                                    title: srv.title,
                                    titleEn: srv.titleEn || '',
                                    description: srv.description,
                                    descriptionEn: srv.descriptionEn || '',
                                    deliverables: srv.deliverables,
                                    deliverablesEn: srv.deliverablesEn || '',
                                    published: srv.published,
                                    sortOrder: srv.sortOrder,
                                  });
                                }}
                                className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  setBusy(true);
                                  try {
                                    await deleteService(srv.id);
                                    showSuccess('Hizmet silindi.');
                                  } catch (err) {
                                    showError(err);
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                                className="p-1.5 rounded-lg border border-zinc-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Experiences Block */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-base font-display font-semibold text-zinc-900">
                        Kariyer ve Deneyim Zaman Çizelgesi
                      </h3>
                      {!editingExpId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExpId('new');
                            setExpDraft({
                              period: '',
                              periodEn: '',
                              role: '',
                              roleEn: '',
                              company: '',
                              summary: '',
                              summaryEn: '',
                              published: true,
                              sortOrder: experiences.length,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Deneyim Ekle</span>
                        </button>
                      )}
                    </div>

                    {editingExpId ? (
                      <form onSubmit={handleSaveExperience} className="space-y-4 border-t border-zinc-200 pt-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.expPeriod.max}
                            value={expDraft.period}
                            onChange={(e) => setExpDraft({ ...expDraft, period: e.target.value })}
                            placeholder="2023 – Günümüz (TR)"
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.expRole.max}
                            value={expDraft.role}
                            onChange={(e) => setExpDraft({ ...expDraft, role: e.target.value })}
                            placeholder="Unvan / Rol (TR)"
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            maxLength={BLUEPRINT_LIMITS.expCompany.max}
                            value={expDraft.company}
                            onChange={(e) => setExpDraft({ ...expDraft, company: e.target.value })}
                            placeholder="Şirket / Stüdyo"
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.expPeriod.max}
                            value={expDraft.periodEn}
                            onChange={(e) =>
                              setExpDraft({ ...expDraft, periodEn: e.target.value })
                            }
                            placeholder="2023 – Present (EN — optional)"
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.expRole.max}
                            value={expDraft.roleEn}
                            onChange={(e) => setExpDraft({ ...expDraft, roleEn: e.target.value })}
                            placeholder="Role / Title (EN — optional)"
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <textarea
                            rows={2}
                            required
                            maxLength={BLUEPRINT_LIMITS.expSummary.max}
                            value={expDraft.summary}
                            onChange={(e) => setExpDraft({ ...expDraft, summary: e.target.value })}
                            placeholder="Sorumluluk ve etki özeti (TR)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                          <textarea
                            rows={2}
                            maxLength={BLUEPRINT_LIMITS.expSummary.max}
                            value={expDraft.summaryEn}
                            onChange={(e) =>
                              setExpDraft({ ...expDraft, summaryEn: e.target.value })
                            }
                            placeholder="Summary of impact & responsibilities (EN — optional)"
                            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingExpId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                          >
                            Vazgeç
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            style={{
                              backgroundColor: site.accentColor,
                              color: getContrastTextForHex(site.accentColor),
                            }}
                            className="px-4 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
                          >
                            Kaydet
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="divide-y divide-zinc-200">
                        {experiences.map((exp) => (
                          <div key={exp.id} className="py-3 flex items-start justify-between gap-4">
                            <div>
                              <p className="text-xs font-mono tabular-nums text-zinc-500">
                                {exp.period}
                              </p>
                              <p className="text-sm font-semibold text-zinc-900 mt-0.5">
                                {exp.role} · {exp.company}
                              </p>
                              <p className="text-xs text-zinc-600 mt-0.5">{exp.summary}</p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingExpId(exp.id);
                                  setExpDraft({
                                    period: exp.period,
                                    periodEn: exp.periodEn || '',
                                    role: exp.role,
                                    roleEn: exp.roleEn || '',
                                    company: exp.company,
                                    summary: exp.summary,
                                    summaryEn: exp.summaryEn || '',
                                    published: exp.published,
                                    sortOrder: exp.sortOrder,
                                  });
                                }}
                                className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  setBusy(true);
                                  try {
                                    await deleteExperience(exp.id);
                                    showSuccess('Deneyim silindi.');
                                  } catch (err) {
                                    showError(err);
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                                className="p-1.5 rounded-lg border border-zinc-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: INBOX & BACKUP */}
              {activeTab === 'inbox' && (
                <div className="space-y-8">
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-display font-semibold text-zinc-900">
                          Gelen İletişim Mesajları
                        </h3>
                        <p className="text-xs text-zinc-500">
                          Ziyaretçilerin iletişim formundan gönderdiği talepler yalnızca size görünür.
                        </p>
                      </div>
                    </div>

                    {messages.length === 0 ? (
                      <div className="py-10 text-center text-sm text-zinc-500 border border-dashed border-zinc-200 rounded-xl">
                        Henüz gelen mesaj bulunmuyor.
                      </div>
                    ) : (
                      <div className="divide-y divide-zinc-200">
                        {messages.map((msg) => (
                          <div key={msg.id} className="py-4 space-y-2">
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <div className="flex items-center gap-2 text-xs text-zinc-500">
                                  <span className="font-semibold text-zinc-900">
                                    {msg.senderName}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{msg.senderEmail}</span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={
                                      msg.isRead ? 'text-zinc-500' : 'text-blue-700 font-medium'
                                    }
                                  >
                                    {msg.isRead ? 'Okundu' : 'Yeni'}
                                  </span>
                                </div>
                                <p className="text-sm font-medium text-zinc-900 mt-1">
                                  {msg.subject}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={async () => {
                                    setBusy(true);
                                    try {
                                      await markMessageRead(msg.id, !msg.isRead);
                                    } catch (err) {
                                      showError(err);
                                    } finally {
                                      setBusy(false);
                                    }
                                  }}
                                  title={msg.isRead ? 'Okunmadı işaretle' : 'Okundu işaretle'}
                                  className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer disabled:opacity-50"
                                >
                                  {msg.isRead ? (
                                    <Mail className="w-3.5 h-3.5" />
                                  ) : (
                                    <MailOpen className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={async () => {
                                    setBusy(true);
                                    try {
                                      await deleteMessage(msg.id);
                                      showSuccess('Mesaj silindi.');
                                    } catch (err) {
                                      showError(err);
                                    } finally {
                                      setBusy(false);
                                    }
                                  }}
                                  aria-label="Mesajı sil"
                                  className="p-1.5 rounded-lg border border-zinc-200 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-line">
                              {msg.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Backup & Reset Utilities */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-display font-semibold text-zinc-900">
                      Yedekleme ve Şablon Sıfırlama
                    </h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleExportJson}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>JSON Yedeği İndir</span>
                      </button>

                      {confirmReset ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleResetDefaults}
                            disabled={busy}
                            className="px-3 py-2 text-xs font-medium bg-rose-600 text-white rounded-lg hover:bg-rose-700 cursor-pointer"
                          >
                            Evet, Varsayılanlara Sıfırla
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmReset(true)}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Başlangıç İçeriğine Sıfırla</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
