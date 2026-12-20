import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  GripVertical,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePortfolio, type ClientItem, type GearItem, type SocialLinkItem } from '../context/PortfolioContext';
import {
  GEAR_LINK_OPTIONS,
  GEAR_PART_OPTIONS,
  type GearCameraPartId,
} from '../data/gear';
import {
  blobToDataUrl,
  buildStoragePaths,
  compressImageFile,
  formatBytes,
  optimizeImagePair,
} from '../utils/compressImage';
import { createUuid, isSupabaseConfigured, supabase, uploadMediaBlob } from '../lib/supabase';
import { SocialIcon } from '../components/ui/SocialIcon';
import { runWithConcurrency } from '../utils/uploadQueue';
import { extractPaletteFromBlob } from '../utils/extractPalette';
import type { DesignMoodboardCategory, MoodboardItem } from '../data/designMoodboards';
import type { DesignCategory, DesignProject, PhotoItem, PhotographyDivision } from '../types/portfolio';

type AdminTab = 'settings' | 'photography' | 'design' | 'cases';

type UploadItemStatus = 'pending' | 'optimizing' | 'done' | 'error' | 'cancelled';

interface UploadQueueItem {
  id: string;
  file: File;
  status: UploadItemStatus;
  originalBytes: number;
  optimizedBytes?: number;
  error?: string;
}

interface ConfirmAction {
  title: string;
  message: string;
  confirmLabel: string;
  /** Optional text the user must type exactly before the destructive button unlocks (e.g. "RESET"). */
  requireText?: string;
  onConfirm: () => void;
}

const AUTH_STORAGE_KEY = 'mv_admin_demo_auth';
const DEMO_EMAIL = 'admin@minindu.studio';
const DEMO_PASS = 'minindu2026';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function extractYear(dateStr: string): string {
  const match = /^(\d{4})/.exec(dateStr);
  return match ? match[1] : String(new Date().getFullYear());
}

export function AdminPage() {
  const cms = usePortfolio();
  const [authed, setAuthed] = useState<boolean>(() => {
    if (isSupabaseConfigured) return false;
    try {
      return window.sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [emailInput, setEmailInput] = useState(isSupabaseConfigured ? '' : DEMO_EMAIL);
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setAuthed(Boolean(data.session));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setAuthed(Boolean(session));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const [tab, setTab] = useState<AdminTab>('settings');
  const [toast, setToast] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction | null>(null);
  const [confirmInput, setConfirmInput] = useState('');

  const requestConfirm = (action: ConfirmAction) => {
    setConfirmInput('');
    setPendingConfirm(action);
  };

  useEffect(() => {
    setSiteDraft(cms.site);
  }, [cms.site]);

  useEffect(() => {
    if (!pendingConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingConfirm(null);
        setConfirmInput('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingConfirm]);

  // Site settings local draft
  const [siteDraft, setSiteDraft] = useState(cms.site);
  const [newSocial, setNewSocial] = useState<SocialLinkItem>({
    id: 'instagram',
    label: 'Instagram',
    handle: '',
    href: '',
  });
  const [editingSocialIndex, setEditingSocialIndex] = useState<number | null>(null);
  const [dragSocialIdx, setDragSocialIdx] = useState<number | null>(null);
  const [dragOverSocialIdx, setDragOverSocialIdx] = useState<number | null>(null);
  const [newClient, setNewClient] = useState<ClientItem>({
    id: '',
    name: '',
    sector: '',
    logo: '',
  });
  const [editingClientIndex, setEditingClientIndex] = useState<number | null>(null);
  const [clientLogoUploading, setClientLogoUploading] = useState(false);
  const clientLogoInputRef = useRef<HTMLInputElement | null>(null);
  const [newGear, setNewGear] = useState({
    code: '',
    title: '',
    subtitle: '',
    itemsText: '',
    linkTo: GEAR_LINK_OPTIONS[0].to,
    cameraPart: 'cam-front-lens' as GearCameraPartId,
  });

  // Photography state
  const [photoDivision, setPhotoDivision] = useState<PhotographyDivision>('southframe');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('');
  const [albumName, setAlbumName] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumYear, setAlbumYear] = useState(todayIsoDate);
  const [photoExifCamera, setPhotoExifCamera] = useState('Sony A7 IV');
  const [photoExifLens, setPhotoExifLens] = useState('50mm f/1.4 GM');
  const [photoCategory, setPhotoCategory] = useState('Commercial');
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Design works upload state
  const [designCat, setDesignCat] = useState<DesignMoodboardCategory>('manipulations');
  const [designFilter, setDesignFilter] = useState<'all' | DesignMoodboardCategory>('all');
  const [designTools, setDesignTools] = useState('Photoshop · Illustrator');
  const [designYear, setDesignYear] = useState(todayIsoDate);
  const [isDraggingDesign, setIsDraggingDesign] = useState(false);
  const designInputRef = useRef<HTMLInputElement | null>(null);

  // Case study form state
  const [caseDraft, setCaseDraft] = useState({
    slug: '',
    title: '',
    subtitle: '',
    category: 'Brand Identity' as DesignCategory,
    year: todayIsoDate(),
    client: '',
    role: 'Lead Designer',
    summary: '',
    coverImage: '',
  });
  const [caseCoverUploading, setCaseCoverUploading] = useState(false);
  const [isDraggingCaseCover, setIsDraggingCaseCover] = useState(false);
  const caseCoverInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (supabase) {
      setAuthSubmitting(true);
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailInput.trim(),
          password: passInput,
        });
        if (error) {
          setAuthError(error.message);
        } else {
          setAuthed(true);
          setPassInput('');
          setSiteDraft(cms.site);
        }
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    if (emailInput.trim().toLowerCase() === DEMO_EMAIL && passInput === DEMO_PASS) {
      setAuthed(true);
      try {
        window.sessionStorage.setItem(AUTH_STORAGE_KEY, 'true');
      } catch {
        // Ignore
      }
      setSiteDraft(cms.site);
    } else {
      setAuthError('Invalid credentials. Use the demo email and password shown below.');
    }
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthed(false);
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleSaveSite = (e: FormEvent) => {
    e.preventDefault();
    cms.updateSite(siteDraft);
    showToast('Site details saved live across the portfolio.');
  };

  const SOCIAL_PRESETS = [
    { id: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/username' },
    { id: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/page' },
    { id: 'behance', label: 'Behance', placeholder: 'https://behance.net/username' },
    { id: 'pinterest', label: 'Pinterest', placeholder: 'https://pinterest.com/username' },
    { id: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/94763691002' },
    { id: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@channel' },
    { id: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/profile' },
    { id: 'x', label: 'X', placeholder: 'https://x.com/handle' },
    { id: 'website', label: 'Website', placeholder: 'https://...' },
  ] as const;

  const normalizeSocialUrl = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const handleSaveSocial = () => {
    if (!newSocial.label.trim() || !newSocial.href.trim()) return;
    const href = normalizeSocialUrl(newSocial.href);
    const derivedHandle =
      newSocial.handle.trim() ||
      href.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
    const platformId =
      newSocial.id ||
      newSocial.label.toLowerCase().replace(/[^a-z0-9]+/g, '-') ||
      `social-${Date.now()}`;

    if (editingSocialIndex !== null && siteDraft.socials[editingSocialIndex]) {
      const updated: SocialLinkItem = {
        id: platformId,
        label: newSocial.label.trim(),
        handle: derivedHandle,
        href,
      };
      const nextSocials = siteDraft.socials.map((s, i) => (i === editingSocialIndex ? updated : s));
      setSiteDraft({ ...siteDraft, socials: nextSocials });
      cms.updateSite({ socials: nextSocials });
      setEditingSocialIndex(null);
      setNewSocial({ id: 'instagram', label: 'Instagram', handle: '', href: '' });
      showToast('Social link updated live.');
      return;
    }

    const item: SocialLinkItem = {
      id: platformId,
      label: newSocial.label.trim(),
      handle: derivedHandle,
      href,
    };
    const nextSocials = [...siteDraft.socials, item];
    setSiteDraft({ ...siteDraft, socials: nextSocials });
    cms.updateSite({ socials: nextSocials });
    setNewSocial({ id: 'instagram', label: 'Instagram', handle: '', href: '' });
    showToast('Social link added.');
  };

  const handleStartEditSocial = (index: number) => {
    const target = siteDraft.socials[index];
    if (!target) return;
    setEditingSocialIndex(index);
    setNewSocial({ ...target });
  };

  const handleCancelEditSocial = () => {
    setEditingSocialIndex(null);
    setNewSocial({ id: 'instagram', label: 'Instagram', handle: '', href: '' });
  };

  const handleDeleteSocial = (index: number) => {
    const nextSocials = siteDraft.socials.filter((_, i) => i !== index);
    setSiteDraft({ ...siteDraft, socials: nextSocials });
    cms.updateSite({ socials: nextSocials });
    if (editingSocialIndex === index) {
      handleCancelEditSocial();
    } else if (editingSocialIndex !== null && index < editingSocialIndex) {
      setEditingSocialIndex(editingSocialIndex - 1);
    }
    showToast('Social link removed.');
  };

  const handleReorderSocial = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    const nextSocials = [...siteDraft.socials];
    const [moved] = nextSocials.splice(fromIndex, 1);
    if (!moved) return;
    nextSocials.splice(toIndex, 0, moved);
    setSiteDraft({ ...siteDraft, socials: nextSocials });
    cms.updateSite({ socials: nextSocials });
    showToast('Social link order updated.');
  };

  const handleClientLogoUpload = async (file: File) => {
    setClientLogoUploading(true);
    try {
      let logoUrl: string;
      if (supabase) {
        const result = await optimizeImagePair(file);
        logoUrl = await uploadMediaBlob(
          `site/client-${Date.now()}.webp`,
          result.thumb.blob,
          result.thumb.blob.type || 'image/webp'
        );
      } else {
        logoUrl = await compressImageFile(file, 480, 0.85);
      }
      setNewClient((prev) => ({ ...prev, logo: logoUrl }));
      showToast(editingClientIndex !== null ? 'Logo updated. Click Save to apply.' : 'Logo ready. Click Add to save.');
    } catch {
      showToast('Could not upload client logo.');
    } finally {
      setClientLogoUploading(false);
      if (clientLogoInputRef.current) clientLogoInputRef.current.value = '';
    }
  };

  const handleSaveClient = () => {
    if (!newClient.name.trim()) return;
    const baseList = siteDraft.clients ?? [];
    if (editingClientIndex !== null && baseList[editingClientIndex]) {
      const updated: ClientItem = {
        id: baseList[editingClientIndex].id,
        name: newClient.name.trim(),
        sector: newClient.sector.trim(),
        ...(newClient.logo ? { logo: newClient.logo } : {}),
      };
      const nextClients = baseList.map((c, i) => (i === editingClientIndex ? updated : c));
      setSiteDraft({ ...siteDraft, clients: nextClients });
      cms.updateSite({ clients: nextClients });
      setEditingClientIndex(null);
      setNewClient({ id: '', name: '', sector: '', logo: '' });
      if (clientLogoInputRef.current) clientLogoInputRef.current.value = '';
      showToast('Client updated live.');
      return;
    }

    const item: ClientItem = {
      id: newClient.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || `client-${Date.now()}`,
      name: newClient.name.trim(),
      sector: newClient.sector.trim(),
      ...(newClient.logo ? { logo: newClient.logo } : {}),
    };
    const nextClients = [...baseList, item];
    setSiteDraft({ ...siteDraft, clients: nextClients });
    cms.updateSite({ clients: nextClients });
    setNewClient({ id: '', name: '', sector: '', logo: '' });
    if (clientLogoInputRef.current) clientLogoInputRef.current.value = '';
    showToast('Client added.');
  };

  const handleStartEditClient = (index: number) => {
    const target = (siteDraft.clients ?? [])[index];
    if (!target) return;
    setEditingClientIndex(index);
    setNewClient({
      id: target.id,
      name: target.name,
      sector: target.sector || '',
      logo: target.logo || '',
    });
  };

  const handleCancelEditClient = () => {
    setEditingClientIndex(null);
    setNewClient({ id: '', name: '', sector: '', logo: '' });
    if (clientLogoInputRef.current) clientLogoInputRef.current.value = '';
  };

  const handleDeleteClient = (index: number) => {
    const nextClients = (siteDraft.clients ?? []).filter((_, i) => i !== index);
    setSiteDraft({ ...siteDraft, clients: nextClients });
    cms.updateSite({ clients: nextClients });
    if (editingClientIndex === index) {
      handleCancelEditClient();
    } else if (editingClientIndex !== null && index < editingClientIndex) {
      setEditingClientIndex(editingClientIndex - 1);
    }
    showToast('Client removed.');
  };

  const handleAddGear = () => {
    if (!newGear.title.trim()) return;
    const linkOpt =
      GEAR_LINK_OPTIONS.find((opt) => opt.to === newGear.linkTo) || GEAR_LINK_OPTIONS[0];
    const items = newGear.itemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const nextIndex = String((siteDraft.gear ?? []).length + 1).padStart(2, '0');
    const entry: GearItem = {
      id: `gear-${Date.now()}`,
      code: newGear.code.trim().toUpperCase() || `${nextIndex} · KIT`,
      title: newGear.title.trim(),
      subtitle: newGear.subtitle.trim() || 'Production equipment & tools',
      items,
      linkLabel: linkOpt.label,
      linkTo: linkOpt.to,
      cameraPart: newGear.cameraPart,
    };
    const nextGear = [...(siteDraft.gear ?? []), entry];
    setSiteDraft({ ...siteDraft, gear: nextGear });
    cms.updateSite({ gear: nextGear });
    setNewGear({
      code: '',
      title: '',
      subtitle: '',
      itemsText: '',
      linkTo: GEAR_LINK_OPTIONS[0].to,
      cameraPart: 'cam-front-lens',
    });
    showToast('Gear card added.');
  };

  const handleDeleteGear = (index: number) => {
    const nextGear = (siteDraft.gear ?? []).filter((_, i) => i !== index);
    setSiteDraft({ ...siteDraft, gear: nextGear });
    cms.updateSite({ gear: nextGear });
    showToast('Gear card removed.');
  };

  const runPhotoQueue = async (queueItems: UploadQueueItem[]) => {
    if (queueItems.length === 0) return;
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploading(true);

    const existingCount =
      photoDivision === 'southframe' ? cms.southframePhotos.length : cms.mininduPhotos.length;
    const targetAlbumId =
      (selectedAlbumId && selectedAlbumId !== '__all__' ? selectedAlbumId : '') ||
      cms.albums.find((a) => a.division === photoDivision)?.id ||
      undefined;

    let succeeded = 0;

    try {
      await runWithConcurrency(queueItems, 3, controller.signal, async (entry, idx) => {
        setUploadQueue((prev) =>
          prev.map((q) => (q.id === entry.id ? { ...q, status: 'optimizing', error: undefined } : q))
        );

        try {
          const result = await optimizeImagePair(entry.file);
          if (controller.signal.aborted) {
            setUploadQueue((prev) =>
              prev.map((q) => (q.id === entry.id ? { ...q, status: 'cancelled' } : q))
            );
            return;
          }

          const photoId = isSupabaseConfigured ? createUuid() : `${photoDivision}-${Date.now()}-${idx}`;
          let thumbUrl: string;
          let displayUrl: string;
          if (supabase) {
            const { thumbPath, displayPath } = buildStoragePaths(photoDivision, targetAlbumId, photoId, 'webp');
            [thumbUrl, displayUrl] = await Promise.all([
              uploadMediaBlob(thumbPath, result.thumb.blob, result.thumb.blob.type || 'image/webp'),
              uploadMediaBlob(displayPath, result.display.blob, result.display.blob.type || 'image/webp'),
            ]);
          } else {
            [thumbUrl, displayUrl] = await Promise.all([
              blobToDataUrl(result.thumb.blob),
              blobToDataUrl(result.display.blob),
            ]);
          }

          const cleanTitle = entry.file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
          const frameNum = String(existingCount + idx + 1).padStart(2, '0');
          const newPhoto: PhotoItem = {
            id: photoId,
            albumId: targetAlbumId,
            frameNumber: `FRM ${frameNum}`,
            title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
            category: photoCategory,
            clientOrSeries:
              photoDivision === 'southframe' ? cms.site.studioName : cms.site.personalPhotoName,
            src: displayUrl,
            thumbSrc: thumbUrl,
            alt: cleanTitle,
            aspect: result.aspect,
            description: `Uploaded via Admin CMS to ${photoDivision === 'southframe' ? 'Southframes' : 'Personal Archive'}.`,
            exif: {
              camera: result.exif.camera || photoExifCamera || 'Unknown Camera',
              lens: result.exif.lens || photoExifLens || 'Unknown Lens',
              focalLength: result.exif.focalLength || '50mm',
              aperture: result.exif.aperture || 'f/2.0',
              shutter: result.exif.shutter || '1/250s',
              iso: result.exif.iso || 'ISO 200',
              location: cms.site.location.split('·')[0].trim(),
              year: result.exif.year || extractYear(albumYear),
            },
          };

          cms.addPhotos(photoDivision, [newPhoto]);
          succeeded += 1;
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.id === entry.id
                ? {
                    ...q,
                    status: 'done',
                    optimizedBytes: result.thumb.bytes + result.display.bytes,
                  }
                : q
            )
          );
        } catch (err) {
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.id === entry.id
                ? {
                    ...q,
                    status: 'error',
                    error: err instanceof Error ? err.message : 'Optimization failed',
                  }
                : q
            )
          );
        }
      });

      if (controller.signal.aborted) {
        setUploadQueue((prev) =>
          prev.map((q) => (q.status === 'pending' ? { ...q, status: 'cancelled' } : q))
        );
        showToast(`Cancelled upload. ${succeeded} photo${succeeded === 1 ? '' : 's'} saved.`);
      } else if (succeeded > 0) {
        showToast(
          `Optimized & uploaded ${succeeded} photo${succeeded === 1 ? '' : 's'} as dual WebP.`
        );
        // Clear completed file names automatically so the upload panel stays clean
        window.setTimeout(() => {
          setUploadQueue((prev) =>
            prev.some((q) => q.status !== 'done') ? prev : []
          );
        }, 2500);
      }
    } finally {
      uploadAbortRef.current = null;
      setUploading(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const processPhotoFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) return;

    const batch: UploadQueueItem[] = list.map((file, i) => ({
      id: `q-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      status: 'pending',
      originalBytes: file.size,
    }));

    setUploadQueue(batch);
    await runPhotoQueue(batch);
  };

  const handleCancelUpload = () => {
    uploadAbortRef.current?.abort();
  };

  const handleRetryFailed = () => {
    const retryItems = uploadQueue.filter((q) => q.status === 'error' || q.status === 'cancelled');
    if (retryItems.length === 0) return;
    setUploadQueue((prev) =>
      prev.map((q) =>
        q.status === 'error' || q.status === 'cancelled'
          ? { ...q, status: 'pending', error: undefined }
          : q
      )
    );
    void runPhotoQueue(retryItems);
  };

  const processDesignFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) return;
    setUploading(true);
    try {
      const catLabel =
        designCat === 'manipulations'
          ? 'Photo Manipulation'
          : designCat === 'flyers'
            ? 'Flyer & Poster'
            : 'Logo & Identity';
      const uploaded: MoodboardItem[] = [];

      const controller = new AbortController();
      await runWithConcurrency(list, 3, controller.signal, async (file, i) => {
        const result = await optimizeImagePair(file);
        const itemId = isSupabaseConfigured ? createUuid() : `${designCat}-${Date.now()}-${i}`;
        let thumbUrl: string;
        let displayUrl: string;
        if (supabase) {
          const { thumbPath, displayPath } = buildStoragePaths('design', designCat, itemId, 'webp');
          [thumbUrl, displayUrl] = await Promise.all([
            uploadMediaBlob(thumbPath, result.thumb.blob, result.thumb.blob.type || 'image/webp'),
            uploadMediaBlob(displayPath, result.display.blob, result.display.blob.type || 'image/webp'),
          ]);
        } else {
          [thumbUrl, displayUrl] = await Promise.all([
            blobToDataUrl(result.thumb.blob),
            blobToDataUrl(result.display.blob),
          ]);
        }
        const extractedSwatches = await extractPaletteFromBlob(result.thumb.blob, 4);
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        uploaded.push({
          id: itemId,
          title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
          category: designCat,
          categoryLabel: catLabel,
          tools: designTools || 'Photoshop',
          year: extractYear(designYear),
          src: displayUrl,
          thumbSrc: thumbUrl,
          alt: cleanTitle,
          aspect: designCat === 'flyers' ? 'portrait' : designCat === 'logos' ? 'square' : 'landscape',
          notes: `Uploaded to ${catLabel} via Admin Console.`,
          swatches: extractedSwatches.length > 0 ? extractedSwatches : ['#0A0A0A', '#D12424', '#EFEEEB'],
        });
      });

      cms.addMoodboardItems(uploaded);
      showToast(`Added ${uploaded.length} optimized WebP design work${uploaded.length > 1 ? 's' : ''}.`);
    } catch {
      showToast('Failed to process design upload.');
    } finally {
      setUploading(false);
      if (designInputRef.current) designInputRef.current.value = '';
    }
  };

  const handleCreateAlbum = (e: FormEvent) => {
    e.preventDefault();
    if (!albumName.trim()) return;
    const newId = cms.addAlbum({
      division: photoDivision,
      name: albumName.trim(),
      description: albumDesc.trim() || 'Curated album collection.',
      year: extractYear(albumYear),
    });
    setSelectedAlbumId(newId);
    setAlbumName('');
    setAlbumDesc('');
    showToast(`Created "${albumName.trim()}" and selected it for upload.`);
  };

  const handleCaseCoverUpload = async (file: File) => {
    setCaseCoverUploading(true);
    try {
      if (supabase) {
        const result = await optimizeImagePair(file);
        const path = `cases/${createUuid()}-cover.webp`;
        const publicUrl = await uploadMediaBlob(path, result.display.blob, result.display.blob.type || 'image/webp');
        setCaseDraft((prev) => ({ ...prev, coverImage: publicUrl }));
      } else {
        const dataUrl = await compressImageFile(file, 1280, 0.82);
        setCaseDraft((prev) => ({ ...prev, coverImage: dataUrl }));
      }
      showToast('Cover image ready.');
    } catch {
      showToast('Could not upload cover image.');
    } finally {
      setCaseCoverUploading(false);
      if (caseCoverInputRef.current) caseCoverInputRef.current.value = '';
    }
  };

  const handleAddCaseStudy = (e: FormEvent) => {
    e.preventDefault();
    if (!caseDraft.title.trim()) return;
    const slug =
      caseDraft.slug.trim() ||
      caseDraft.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const indexStr = String(cms.designProjects.length + 1).padStart(2, '0');
    const cover =
      caseDraft.coverImage ||
      cms.designProjects[0]?.coverImage ||
      '';

    const newProject: DesignProject = {
      slug,
      index: indexStr,
      title: caseDraft.title.trim(),
      subtitle: caseDraft.subtitle.trim() || 'Visual Identity & Direction',
      category: (caseDraft.category.trim() || 'Brand Identity') as DesignCategory,
      year: extractYear(caseDraft.year),
      client: caseDraft.client.trim() || 'Private Commission',
      role: caseDraft.role.trim() || 'Lead Designer',
      deliverables: ['Visual Direction', 'Design System', 'Production'],
      coverImage: cover,
      summary: caseDraft.summary.trim() || 'Created and published from the Admin Console.',
      challenge: 'Defining a sharp, cohesive visual presence tailored to the client brief.',
      approach: 'Structured Swiss-grid hierarchy paired with deliberate tonal contrast.',
      outcome: 'Delivered ready for both print and digital deployment.',
      metrics: [
        { label: 'Scope', value: 'Full Direction' },
        { label: 'Year', value: extractYear(caseDraft.year) },
        { label: 'Status', value: 'Published' },
      ],
      plates: cover ? [{ src: cover, caption: `FIG 01: ${caseDraft.title.trim()}`, aspect: 'wide' }] : [],
    };
    cms.upsertDesignProject(newProject);
    setCaseDraft({
      slug: '',
      title: '',
      subtitle: '',
      category: 'Brand Identity' as DesignCategory,
      year: todayIsoDate(),
      client: '',
      role: 'Lead Designer',
      summary: '',
      coverImage: '',
    });
    if (caseCoverInputRef.current) caseCoverInputRef.current.value = '';
    showToast('Case study published.');
  };

  if (!authed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#EFEEEB] px-6 py-24 text-[#0A0A0A]">
        <div className="w-full max-w-md border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-8 sm:p-10">
          <span className="font-archivo text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--accent-primary)]">
            Admin Console · {isSupabaseConfigured ? 'Supabase Live' : 'Mock Mode'}
          </span>
          <h1 className="mt-3 text-3xl font-medium tracking-[-0.025em] text-[#0A0A0A]">
            Sign in to Studio<span className="text-[var(--accent-primary)]">.</span>
          </h1>
          <p className="mt-2 text-sm text-[#6B6862]">
            Manage studio details, albums, photography uploads, and design archives.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[#6B6862]">
                Email
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="mt-1.5 w-full border-b border-[#CCC9C4] bg-transparent py-2 text-sm text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[#6B6862]">
                Password
              </label>
              <input
                type="password"
                required
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="Enter password"
                className="mt-1.5 w-full border-b border-[#CCC9C4] bg-transparent py-2 text-sm text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
              />
            </div>

            {authError && <p className="text-xs font-medium text-[var(--accent-primary)]">{authError}</p>}

            <button type="submit" disabled={authSubmitting} className="btn-pamidor-dark w-full disabled:opacity-60">
              <span>{authSubmitting ? 'Signing in...' : 'Enter Admin Panel'}</span>
              <ArrowRight className="pamidor-arrow h-4 w-4" />
            </button>
          </form>

          {!isSupabaseConfigured && (
            <div className="mt-6 border-t border-[#CCC9C4] pt-4 font-archivo text-[11px] text-[#6B6862]">
              <div>Demo Email: <strong className="text-[#0A0A0A]">{DEMO_EMAIL}</strong></div>
              <div className="mt-0.5">Demo Password: <strong className="text-[#0A0A0A]">{DEMO_PASS}</strong></div>
            </div>
          )}
        </div>
      </main>
    );
  }

  const activePhotos = photoDivision === 'southframe' ? cms.southframePhotos : cms.mininduPhotos;
  const divisionAlbums = cms.albums.filter((a) => a.division === photoDivision);
  const currentAlbum =
    divisionAlbums.find((a) => a.id === selectedAlbumId) || divisionAlbums[0] || null;
  const currentAlbumId = currentAlbum?.id || '';
  const visiblePhotos =
    selectedAlbumId === '__all__' || !currentAlbum
      ? activePhotos
      : activePhotos.filter((p) => p.albumId === currentAlbum.id);

  return (
    <main className="min-h-screen bg-[#EFEEEB] pt-24 pb-24 text-[#0A0A0A]">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        {/* Admin Top Header */}
        <header className="flex flex-col justify-between gap-6 border-b-[1.5px] border-[#CCC9C4] pb-6 lg:flex-row lg:items-end">
          <div>
            <span className="font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
              Studio CMS · {cms.isSupabaseEnabled ? 'Supabase Live Sync' : 'Local Mock Persistence'}
            </span>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.03em] sm:text-5xl">
              {cms.site.brandWordmark} Admin
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/" className="btn-pamidor-outline !py-2 !text-xs">
              <span>View Live Site</span>
              <ArrowRight className="pamidor-arrow h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Reset All Studio Data?',
                  message:
                    'This will permanently clear all local edits, uploaded photos, albums, design works, and custom case studies, restoring the original default portfolio content.',
                  confirmLabel: 'Reset Everything',
                  requireText: 'RESET',
                  onConfirm: () => {
                    cms.resetAllData();
                    showToast('Studio data reset to defaults.');
                  },
                })
              }
              className="inline-flex items-center gap-1.5 border border-[#B8B5B0] px-3.5 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B6862] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-[#0A0A0A] px-3.5 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-white transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        {/* Tabs */}
        <nav className="mt-8 flex flex-wrap gap-2 border-b-[1.5px] border-[#CCC9C4] pb-6">
          {(
            [
              { id: 'settings', label: 'Site Details & Socials' },
              { id: 'photography', label: `Photography (${cms.southframePhotos.length + cms.mininduPhotos.length})` },
              { id: 'design', label: `Design Works (${cms.designMoodboards.length})` },
              { id: 'cases', label: `Case Studies (${cms.designProjects.length})` },
            ] as Array<{ id: AdminTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`border px-4 py-2.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase transition-colors ${
                tab === item.id
                  ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                  : 'border-[#B8B5B0] bg-transparent text-[#0A0A0A] hover:border-[#0A0A0A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Toast notification */}
        {toast && (
          <div className="fixed right-6 bottom-20 z-50 flex items-center gap-2 border border-[#0A0A0A] bg-[#0A0A0A] px-4 py-3 font-archivo text-xs font-medium tracking-[0.06em] text-white shadow-xl">
            <Check className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>{toast}</span>
          </div>
        )}

        {/* TAB 1: SITE SETTINGS & SOCIAL LINKS */}
        {tab === 'settings' && (
          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
            <form
              onSubmit={handleSaveSite}
              className="space-y-6 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-7"
            >
              <h2 className="text-xl font-medium tracking-[-0.015em]">Studio Identity &amp; Contact</h2>

              {/* Author Portrait Upload (displays in About / Practice & Philosophy section) */}
              <div className="flex flex-wrap items-center gap-5 border-b border-[#CCC9C4] pb-6">
                <div className="h-20 w-20 shrink-0 overflow-hidden border border-[#CCC9C4] bg-[#0D0D0B]">
                  {siteDraft.authorImage ? (
                    <img
                      src={siteDraft.authorImage}
                      alt={siteDraft.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : null}
                </div>
                <div className="space-y-2">
                  <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Author Portrait (About Section)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#0A0A0A] bg-[#0A0A0A] px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-white transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            let nextUrl: string;
                            if (supabase) {
                              const result = await optimizeImagePair(file);
                              nextUrl = await uploadMediaBlob(
                                `site/author-portrait-${Date.now()}.webp`,
                                result.display.blob,
                                result.display.blob.type || 'image/webp'
                              );
                            } else {
                              nextUrl = await compressImageFile(file, 960, 0.84);
                            }
                            setSiteDraft((prev) => ({ ...prev, authorImage: nextUrl }));
                            cms.updateSite({ authorImage: nextUrl });
                            showToast('Author portrait updated live.');
                          } catch {
                            showToast('Could not upload portrait image.');
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <span className="text-xs text-[#6B6862]">Shown in Practice &amp; Philosophy</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Studio Wordmark (Navbar &amp; Footer)
                  </label>
                  <input
                    type="text"
                    value={siteDraft.brandWordmark}
                    onChange={(e) => setSiteDraft({ ...siteDraft, brandWordmark: e.target.value })}
                    className="mt-1.5 w-full border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Author Full Name
                  </label>
                  <input
                    type="text"
                    value={siteDraft.name}
                    onChange={(e) => setSiteDraft({ ...siteDraft, name: e.target.value })}
                    className="mt-1.5 w-full border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={siteDraft.email}
                    onChange={(e) => setSiteDraft({ ...siteDraft, email: e.target.value })}
                    className="mt-1.5 w-full border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    WhatsApp / Phone Number
                  </label>
                  <input
                    type="text"
                    value={siteDraft.phone}
                    onChange={(e) => setSiteDraft({ ...siteDraft, phone: e.target.value })}
                    className="mt-1.5 w-full border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Location
                  </label>
                  <input
                    type="text"
                    value={siteDraft.location}
                    onChange={(e) => setSiteDraft({ ...siteDraft, location: e.target.value })}
                    className="mt-1.5 w-full border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={siteDraft.tagline}
                    onChange={(e) => setSiteDraft({ ...siteDraft, tagline: e.target.value })}
                    className="mt-1.5 w-full border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Extended Bio
                  </label>
                  <textarea
                    rows={4}
                    value={siteDraft.extendedBio}
                    onChange={(e) => setSiteDraft({ ...siteDraft, extendedBio: e.target.value })}
                    className="mt-1.5 w-full resize-none border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
              </div>

              <button type="submit" className="btn-pamidor-dark">
                <span>Save Studio Details</span>
                <Check className="h-4 w-4" />
              </button>
            </form>

            {/* Social Media Links Manager (Draggable reorder) */}
            <div className="space-y-6 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-5">
              <div className="flex items-end justify-between gap-2">
                <h2 className="text-xl font-medium tracking-[-0.015em]">Social Media Links</h2>
                <span className="font-archivo text-[10px] tracking-[0.08em] uppercase text-[#6B6862]">
                  Drag to reorder
                </span>
              </div>

              <div className="divide-y divide-[#CCC9C4] border-y border-[#CCC9C4]">
                {siteDraft.socials.map((soc, idx) => {
                  const isDragged = dragSocialIdx === idx;
                  const isDropTarget = dragOverSocialIdx === idx && dragSocialIdx !== idx;
                  const isEditing = editingSocialIndex === idx;
                  return (
                    <div
                      key={`${soc.id}-${idx}`}
                      draggable
                      onDragStart={(e) => {
                        setDragSocialIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverSocialIdx !== idx) setDragOverSocialIdx(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragSocialIdx !== null) {
                          handleReorderSocial(dragSocialIdx, idx);
                        }
                        setDragSocialIdx(null);
                        setDragOverSocialIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragSocialIdx(null);
                        setDragOverSocialIdx(null);
                      }}
                      className={`flex cursor-grab items-center justify-between gap-2 py-3 transition-colors active:cursor-grabbing ${
                        isDragged ? 'opacity-45' : ''
                      } ${
                        isEditing ? 'bg-[var(--accent-tint)] px-2' : ''
                      } ${
                        isDropTarget ? 'bg-[var(--accent-tint)] border-t-2 border-t-[var(--accent-primary)]' : ''
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <GripVertical className="h-4 w-4 shrink-0 text-[#9E9991]" aria-hidden="true" />
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#CCC9C4] bg-[#EFEEEB]/60 text-[#0A0A0A]">
                          <SocialIcon id={soc.id || soc.label} className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="font-archivo text-xs font-medium uppercase tracking-[0.06em]">
                            {soc.label}
                          </div>
                          <div className="truncate text-xs text-[#6B6862]">{soc.href}</div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleStartEditSocial(idx)}
                          aria-label={`Edit ${soc.label}`}
                          title={`Edit ${soc.label}`}
                          className="p-2 text-[#6B6862] transition-colors hover:text-[#0A0A0A]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: `Remove ${soc.label}?`,
                              message: `Remove "${soc.handle}" from your portfolio socials and contact section?`,
                              confirmLabel: 'Remove Link',
                              onConfirm: () => handleDeleteSocial(idx),
                            })
                          }
                          aria-label={`Remove ${soc.label}`}
                          title={`Remove ${soc.label}`}
                          className="p-2 text-[#6B6862] transition-colors hover:text-[var(--accent-primary)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3.5 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    {editingSocialIndex !== null ? 'Edit Social Link' : 'Add New Link'}
                  </span>
                  {editingSocialIndex !== null && (
                    <button
                      type="button"
                      onClick={handleCancelEditSocial}
                      className="font-archivo text-[10px] font-medium uppercase text-[#0A0A0A] underline-offset-2 hover:underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {/* Clickable Social Platform Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {SOCIAL_PRESETS.map((preset) => {
                    const active =
                      newSocial.id === preset.id ||
                      newSocial.label.toLowerCase() === preset.label.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setNewSocial((prev) => ({
                            ...prev,
                            id: preset.id,
                            label: preset.label,
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-archivo text-[10px] font-medium uppercase tracking-[0.06em] transition-colors ${
                          active
                            ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                            : 'border-[#CCC9C4] bg-[#EFEEEB]/50 text-[#0A0A0A] hover:border-[#0A0A0A]'
                        }`}
                      >
                        <SocialIcon id={preset.id} className="h-3 w-3" />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="block font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Display Label
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Instagram · Southframes"
                    value={newSocial.label}
                    onChange={(e) => setNewSocial({ ...newSocial, label: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Profile URL
                  </label>
                  <input
                    type="text"
                    placeholder={
                      SOCIAL_PRESETS.find((p) => p.id === newSocial.id)?.placeholder ??
                      'https://...'
                    }
                    value={newSocial.href}
                    onChange={(e) => setNewSocial({ ...newSocial, href: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Handle (optional, auto-filled from URL)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. @southframes.by.minindu"
                    value={newSocial.handle}
                    onChange={(e) => setNewSocial({ ...newSocial, handle: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveSocial}
                  disabled={!newSocial.label.trim() || !newSocial.href.trim()}
                  className="btn-pamidor-outline w-full disabled:opacity-45"
                >
                  {editingSocialIndex !== null ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Save Changes</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>Add Social Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Trusted Clients & Collaborators Manager */}
            <div className="space-y-6 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-12">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-medium tracking-[-0.015em]">
                    Trusted Clients &amp; Collaborators
                  </h2>
                  <p className="mt-1 text-xs text-[#6B6862]">
                    Shown below the Visual Archive on the home page. Upload an optional logo or leave
                    blank for a clean typographic wordmark.
                  </p>
                </div>
                <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                  {(siteDraft.clients ?? []).length} Clients
                </span>
              </div>

              {(siteDraft.clients ?? []).length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(siteDraft.clients ?? []).map((client, idx) => {
                    const isEditing = editingClientIndex === idx;
                    return (
                      <div
                        key={`${client.id}-${idx}`}
                        className={`flex items-center justify-between gap-3 border p-3.5 transition-colors ${
                          isEditing
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                            : 'border-[#CCC9C4] bg-[#EFEEEB]/40'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {client.logo ? (
                            <div className="flex h-10 w-14 shrink-0 items-center justify-center border border-[#CCC9C4]/70 bg-[#FFFFFF] p-1">
                              <img
                                src={client.logo}
                                alt={client.name}
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          ) : (
                            <div className="flex h-10 w-14 shrink-0 items-center justify-center border border-dashed border-[#CCC9C4] bg-[#FFFFFF]/60 font-archivo text-[9px] uppercase text-[#6B6862]">
                              No logo
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-[#0A0A0A]">
                              {client.name}
                            </div>
                            {client.sector && (
                              <div className="truncate font-archivo text-[10px] uppercase text-[#6B6862]">
                                {client.sector}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleStartEditClient(idx)}
                            aria-label={`Edit ${client.name}`}
                            title={`Edit ${client.name}`}
                            className="p-2 text-[#6B6862] transition-colors hover:text-[#0A0A0A]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: `Remove ${client.name}?`,
                                message: `Remove "${client.name}" from the Trusted Clients strip?`,
                                confirmLabel: 'Remove Client',
                                onConfirm: () => handleDeleteClient(idx),
                              })
                            }
                            aria-label={`Remove ${client.name}`}
                            title={`Remove ${client.name}`}
                            className="p-2 text-[#6B6862] transition-colors hover:text-[var(--accent-primary)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-4 border-t border-[#CCC9C4] pt-5">
                {editingClientIndex !== null && (
                  <div className="flex items-center justify-between gap-2 bg-[var(--accent-tint)] px-3 py-2 text-xs">
                    <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                      Editing: {(siteDraft.clients ?? [])[editingClientIndex]?.name}
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelEditClient}
                      className="font-archivo text-[10px] font-medium uppercase text-[#0A0A0A] underline-offset-2 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="sm:col-span-4">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Client / Brand Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Cinnamon Grand"
                      value={newClient.name}
                      onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                      className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Sector (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Hospitality"
                      value={newClient.sector}
                      onChange={(e) => setNewClient({ ...newClient, sector: e.target.value })}
                      className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Client Logo (optional)
                    </label>
                    {newClient.logo ? (
                      <div className="mt-1 flex h-[38px] items-center justify-between gap-2 border border-[#CCC9C4] bg-[#FFFFFF] px-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <img
                            src={newClient.logo}
                            alt="Client logo preview"
                            className="h-6 w-8 shrink-0 object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => clientLogoInputRef.current?.click()}
                            className="truncate font-archivo text-[10px] font-medium uppercase text-[#0A0A0A] hover:underline"
                          >
                            Replace
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setNewClient((prev) => ({ ...prev, logo: '' }));
                            if (clientLogoInputRef.current) clientLogoInputRef.current.value = '';
                          }}
                          aria-label="Remove logo"
                          className="p-1 text-[#6B6862] hover:text-[var(--accent-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="mt-1 inline-flex h-[38px] w-full cursor-pointer items-center justify-center gap-2 border border-dashed border-[#B8B5B0] bg-[#EFEEEB]/50 px-3 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#0A0A0A] transition-colors hover:border-[#0A0A0A]">
                        <Upload className="h-3.5 w-3.5" />
                        <span className="truncate">
                          {clientLogoUploading ? 'Uploading...' : 'Upload Logo'}
                        </span>
                        <input
                          ref={clientLogoInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleClientLogoUpload(file);
                          }}
                        />
                      </label>
                    )}
                    {newClient.logo && (
                      <input
                        ref={clientLogoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleClientLogoUpload(file);
                        }}
                      />
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleSaveClient}
                      disabled={clientLogoUploading || !newClient.name.trim()}
                      className="btn-pamidor-dark h-[38px] w-full !py-0 !text-xs disabled:opacity-50"
                    >
                      {editingClientIndex !== null ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Save</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Gear & Tools Manager */}
            <div className="space-y-6 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-12">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-medium tracking-[-0.015em]">
                    Gear &amp; Tools
                  </h2>
                  <p className="mt-1 text-xs text-[#6B6862]">
                    Shown beneath the 3D camera on the home page. Enter comma-separated specs
                    (e.g. Sony A7 IV, 50mm f/1.4 GM, 24-70mm f/2.8).
                  </p>
                </div>
                <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                  {(siteDraft.gear ?? []).length} Cards
                </span>
              </div>

              {(siteDraft.gear ?? []).length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {(siteDraft.gear ?? []).map((gear, idx) => (
                    <div
                      key={`${gear.id}-${idx}`}
                      className="flex flex-col justify-between gap-3 border border-[#CCC9C4] bg-[#EFEEEB]/40 p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                            {gear.code}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: `Remove "${gear.title}"?`,
                                message: `Remove "${gear.title}" from the Gear & Tools section?`,
                                confirmLabel: 'Remove Card',
                                onConfirm: () => handleDeleteGear(idx),
                              })
                            }
                            aria-label={`Remove ${gear.title}`}
                            className="p-1 text-[#6B6862] transition-colors hover:text-[var(--accent-primary)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-1.5 text-sm font-medium text-[#0A0A0A]">{gear.title}</div>
                        <div className="mt-0.5 text-xs text-[#6B6862]">{gear.subtitle}</div>
                        {gear.items.length > 0 && (
                          <div className="mt-2 border-t border-[#CCC9C4]/70 pt-2 text-[11px] text-[#0A0A0A]/80">
                            {gear.items.join(' · ')}
                          </div>
                        )}
                      </div>
                      <div className="font-archivo text-[9px] uppercase tracking-[0.08em] text-[#6B6862]">
                        {gear.linkLabel}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 border-t border-[#CCC9C4] pt-5 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-2">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Label Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 05 · AUDIO"
                    value={newGear.code}
                    onChange={(e) => setNewGear({ ...newGear, code: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Audio & Video"
                    value={newGear.title}
                    onChange={(e) => setNewGear({ ...newGear, title: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Short Subtitle
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Run-and-gun sound kit"
                    value={newGear.subtitle}
                    onChange={(e) => setNewGear({ ...newGear, subtitle: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Gear Items (comma separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Rode Wireless PRO, Sony FX3"
                    value={newGear.itemsText}
                    onChange={(e) => setNewGear({ ...newGear, itemsText: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Bottom Link
                  </label>
                  <select
                    value={newGear.linkTo}
                    onChange={(e) => setNewGear({ ...newGear, linkTo: e.target.value })}
                    className="mt-1 w-full border border-[#CCC9C4] bg-[#FFFFFF] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  >
                    {GEAR_LINK_OPTIONS.map((opt) => (
                      <option key={opt.to} value={opt.to}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-5">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    3D Camera Hover Highlight
                  </label>
                  <select
                    value={newGear.cameraPart}
                    onChange={(e) =>
                      setNewGear({ ...newGear, cameraPart: e.target.value as GearCameraPartId })
                    }
                    className="mt-1 w-full border border-[#CCC9C4] bg-[#FFFFFF] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  >
                    {GEAR_PART_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAddGear}
                    className="btn-pamidor-dark h-[38px] w-full !py-0 !text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Gear</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PHOTOGRAPHY ALBUMS & BULK UPLOAD */}
        {tab === 'photography' && (
          <div className="mt-10 space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['southframe', 'minindu'] as PhotographyDivision[]).map((div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => {
                      setPhotoDivision(div);
                      setSelectedAlbumId('');
                    }}
                    className={`border px-4 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase transition-colors ${
                      photoDivision === div
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[#B8B5B0] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A]'
                    }`}
                  >
                    {div === 'southframe' ? 'Southframes Studio' : 'Minindu Personal'}
                  </button>
                ))}
              </div>
              <span className="font-archivo text-[10px] tracking-[0.08em] uppercase text-[#6B6862]">
                {divisionAlbums.length} album{divisionAlbums.length === 1 ? '' : 's'} · {activePhotos.length} photo{activePhotos.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Step 1: Albums Selector & Creator */}
              <div className="space-y-4 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 lg:col-span-5">
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Step 1
                  </span>
                  <h2 className="mt-0.5 text-xl font-medium">Choose or Create Album</h2>
                </div>

                {/* Clickable Album Cards */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAlbumId('__all__')}
                    className={`flex w-full items-center justify-between border px-3.5 py-2.5 text-left transition-colors ${
                      selectedAlbumId === '__all__'
                        ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                        : 'border-[#CCC9C4] bg-[#EFEEEB]/50 text-[#0A0A0A] hover:border-[#0A0A0A]'
                    }`}
                  >
                    <span className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase">
                      All Photos in Division
                    </span>
                    <span
                      className={`font-archivo text-[10px] ${
                        selectedAlbumId === '__all__' ? 'text-white/80' : 'text-[#6B6862]'
                      }`}
                    >
                      {activePhotos.length}
                    </span>
                  </button>

                  {divisionAlbums.map((alb) => {
                    const albumPhotos = activePhotos.filter((p) => p.albumId === alb.id);
                    const coverPhoto =
                      albumPhotos.find((p) => p.id === alb.coverPhotoId) || albumPhotos[0];
                    const isSelected = selectedAlbumId !== '__all__' && currentAlbumId === alb.id;

                    return (
                      <div
                        key={alb.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedAlbumId(alb.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedAlbumId(alb.id);
                          }
                        }}
                        className={`flex cursor-pointer items-center gap-3 border p-2.5 transition-colors ${
                          isSelected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                            : 'border-[#CCC9C4] bg-[#FFFFFF] hover:border-[#0A0A0A]'
                        }`}
                      >
                        <div className="h-12 w-16 shrink-0 overflow-hidden bg-[#EFEEEB]">
                          {coverPhoto ? (
                            <img
                              src={coverPhoto.thumbSrc || coverPhoto.src}
                              alt={alb.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#6B6862]">
                              <ImagePlus className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-[#0A0A0A]">
                              {alb.name}
                            </span>
                            {isSelected && (
                              <span className="shrink-0 bg-[var(--accent-primary)] px-1.5 py-0.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-white">
                                Selected
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-[#6B6862]">
                            {albumPhotos.length} photo{albumPhotos.length === 1 ? '' : 's'} · {alb.year}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            requestConfirm({
                              title: `Delete album "${alb.name}"?`,
                              message:
                                'This removes the album entry. Photos inside will remain in the gallery as unassigned.',
                              confirmLabel: 'Delete Album',
                              onConfirm: () => {
                                cms.deleteAlbum(alb.id);
                                if (selectedAlbumId === alb.id) setSelectedAlbumId('');
                                showToast('Album deleted.');
                              },
                            });
                          }}
                          aria-label={`Delete album ${alb.name}`}
                          className="shrink-0 p-1.5 text-[#6B6862] hover:text-[var(--accent-primary)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Create New Album Form */}
                <form
                  onSubmit={handleCreateAlbum}
                  className="space-y-2.5 border-t border-[#CCC9C4] pt-4"
                >
                  <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                    Create New Album
                  </div>
                  <input
                    type="text"
                    placeholder="Album title (e.g. Galle Fort Shoot)"
                    value={albumName}
                    onChange={(e) => setAlbumName(e.target.value)}
                    className="w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Short description (optional)"
                      value={albumDesc}
                      onChange={(e) => setAlbumDesc(e.target.value)}
                      className="flex-1 border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                    <input
                      type="date"
                      aria-label="Album date"
                      value={albumYear}
                      onChange={(e) => setAlbumYear(e.target.value)}
                      className="w-36 shrink-0 border border-[#CCC9C4] bg-[#FFFFFF] px-2.5 py-2 text-xs focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                  <button type="submit" className="btn-pamidor-dark w-full !py-2 !text-xs">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create &amp; Select Album</span>
                  </button>
                </form>
              </div>

              {/* Step 2: Bulk Drag & Drop Uploader */}
              <div className="space-y-4 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                      Step 2
                    </span>
                    <h2 className="mt-0.5 text-xl font-medium">
                      Upload Photos to{' '}
                      <span className="text-[var(--accent-primary)]">
                        {currentAlbum ? currentAlbum.name : 'Unassigned'}
                      </span>
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Category Tag
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Commercial"
                      value={photoCategory}
                      onChange={(e) => setPhotoCategory(e.target.value)}
                      className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-xs focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Camera (fallback)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sony A7 IV"
                      value={photoExifCamera}
                      onChange={(e) => setPhotoExifCamera(e.target.value)}
                      className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-xs focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Lens (fallback)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 50mm f/1.4 GM"
                      value={photoExifLens}
                      onChange={(e) => setPhotoExifLens(e.target.value)}
                      className="mt-1 w-full border border-[#CCC9C4] px-3 py-2 text-xs focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                </div>

                <div
                  onDragOver={(e: DragEvent) => {
                    e.preventDefault();
                    setIsDraggingPhoto(true);
                  }}
                  onDragLeave={() => setIsDraggingPhoto(false)}
                  onDrop={(e: DragEvent) => {
                    e.preventDefault();
                    setIsDraggingPhoto(false);
                    if (e.dataTransfer.files?.length) {
                      void processPhotoFiles(e.dataTransfer.files);
                    }
                  }}
                  onClick={() => photoInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center border-2 border-dashed p-12 text-center transition-colors ${
                    isDraggingPhoto
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                      : 'border-[#B8B5B0] bg-[#EFEEEB]/50 hover:border-[#0A0A0A]'
                  }`}
                >
                  <Upload className="h-6 w-6 text-[var(--accent-primary)]" />
                  <p className="mt-3 text-sm font-medium">
                    {uploading
                      ? 'Compressing & uploading...'
                      : `Drop photos here to add to ${currentAlbum ? `"${currentAlbum.name}"` : 'gallery'}`}
                  </p>
                  <p className="mt-1 text-xs text-[#6B6862]">
                    Or click to pick multiple files · Auto-generates 800px thumb + 2000px display WebP
                  </p>
                  <input
                    ref={photoInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        void processPhotoFiles(e.target.files);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>

                {uploadQueue.length > 0 && (() => {
                  const totalCount = uploadQueue.length;
                  const doneCount = uploadQueue.filter((q) => q.status === 'done').length;
                  const failedCount = uploadQueue.filter(
                    (q) => q.status === 'error' || q.status === 'cancelled'
                  ).length;
                  const originalTotal = uploadQueue.reduce((sum, q) => sum + q.originalBytes, 0);
                  const optimizedTotal = uploadQueue.reduce(
                    (sum, q) => sum + (q.optimizedBytes ?? 0),
                    0
                  );
                  const pct = Math.round(((doneCount + failedCount) / totalCount) * 100);

                  return (
                    <div className="space-y-2.5 border border-[#CCC9C4] bg-[#EFEEEB]/50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#0A0A0A]">
                          Queue: {doneCount} / {totalCount} done
                          {failedCount > 0 ? ` · ${failedCount} failed` : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          {optimizedTotal > 0 && (
                            <span className="font-archivo text-[10px] text-[#6B6862]">
                              {formatBytes(originalTotal)} → {formatBytes(optimizedTotal)}
                            </span>
                          )}
                          {uploading ? (
                            <button
                              type="button"
                              onClick={handleCancelUpload}
                              className="inline-flex items-center gap-1 border border-[#B8B5B0] bg-[#FFFFFF] px-2 py-1 font-archivo text-[10px] uppercase text-[#0A0A0A] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                            >
                              <X className="h-3 w-3" />
                              Cancel
                            </button>
                          ) : (
                            <>
                              {failedCount > 0 && (
                                <button
                                  type="button"
                                  onClick={handleRetryFailed}
                                  className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-[#0A0A0A] px-2 py-1 font-archivo text-[10px] uppercase text-white hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Retry Failed
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setUploadQueue([])}
                                className="px-1.5 py-1 font-archivo text-[10px] uppercase text-[#6B6862] hover:text-[#0A0A0A]"
                              >
                                Clear
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden bg-[#CCC9C4]">
                        <div
                          className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="max-h-36 space-y-1 overflow-y-auto pr-1 text-[11px]">
                        {uploadQueue.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-2">
                            <span className="truncate text-[#0A0A0A]">{item.file.name}</span>
                            <span
                              className={`shrink-0 font-archivo text-[10px] uppercase ${
                                item.status === 'done'
                                  ? 'text-emerald-700'
                                  : item.status === 'error' || item.status === 'cancelled'
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[#6B6862]'
                              }`}
                            >
                              {item.status === 'done' && item.optimizedBytes
                                ? `${formatBytes(item.optimizedBytes)}`
                                : item.status === 'optimizing'
                                  ? 'WebP...'
                                  : item.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Filtered Album Photos Section */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#CCC9C4] pb-3">
                <div>
                  <h3 className="text-lg font-medium">
                    {selectedAlbumId === '__all__' || !currentAlbum
                      ? `All ${photoDivision === 'southframe' ? 'Southframes' : 'Minindu'} Photos`
                      : currentAlbum.name}
                  </h3>
                  <p className="text-xs text-[#6B6862]">
                    {visiblePhotos.length} photo{visiblePhotos.length === 1 ? '' : 's'}
                    {currentAlbum && selectedAlbumId !== '__all__'
                      ? ' · Click the star on any photo to set the album cover.'
                      : ''}
                  </p>
                </div>
                {currentAlbum && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedAlbumId(selectedAlbumId === '__all__' ? currentAlbum.id : '__all__')
                    }
                    className="border border-[#B8B5B0] bg-[#FFFFFF] px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#0A0A0A] transition-colors hover:border-[#0A0A0A]"
                  >
                    {selectedAlbumId === '__all__'
                      ? `Show only "${currentAlbum.name}"`
                      : 'Show all photos'}
                  </button>
                )}
              </div>

              {visiblePhotos.length === 0 ? (
                <div className="border border-dashed border-[#B8B5B0] bg-[#FFFFFF] px-6 py-14 text-center">
                  <ImagePlus className="mx-auto h-6 w-6 text-[#6B6862]" />
                  <p className="mt-2 text-sm font-medium text-[#0A0A0A]">
                    No photos in {currentAlbum ? `"${currentAlbum.name}"` : 'this album'} yet
                  </p>
                  <p className="mt-1 text-xs text-[#6B6862]">
                    Drag and drop photos into the Step 2 upload box above to fill this album.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {visiblePhotos.map((photo) => {
                    const targetAlb =
                      divisionAlbums.find((a) => a.id === photo.albumId) || currentAlbum;
                    const isCover = Boolean(targetAlb && targetAlb.coverPhotoId === photo.id);
                    return (
                      <div
                        key={photo.id}
                        className="group relative overflow-hidden border border-[#CCC9C4] bg-[#FFFFFF]"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#0D0D0B]">
                          <img
                            src={photo.thumbSrc || photo.src}
                            alt={photo.alt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 p-2.5">
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium">{photo.title}</div>
                            <div className="truncate font-archivo text-[10px] uppercase text-[#6B6862]">
                              {selectedAlbumId === '__all__' && targetAlb
                                ? `${targetAlb.name} · ${photo.category}`
                                : photo.category}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {targetAlb && (
                              <button
                                type="button"
                                onClick={() => {
                                  cms.setAlbumCover(targetAlb.id, photo.id);
                                  showToast(`Set as cover for "${targetAlb.name}".`);
                                }}
                                title={`Set as cover for ${targetAlb.name}`}
                                className={`p-1.5 transition-colors ${
                                  isCover
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[#6B6862] hover:text-[#0A0A0A]'
                                }`}
                              >
                                <Star className={`h-3.5 w-3.5 ${isCover ? 'fill-current' : ''}`} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: `Delete photo "${photo.title}"?`,
                                  message:
                                    'This permanently removes the photo from the gallery.',
                                  confirmLabel: 'Delete Photo',
                                  onConfirm: () => {
                                    cms.deletePhoto(photoDivision, photo.id);
                                    showToast('Photo removed.');
                                  },
                                })
                              }
                              title="Delete photo"
                              aria-label={`Delete photo ${photo.title}`}
                              className="p-1.5 text-[#6B6862] hover:text-[var(--accent-primary)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: DESIGN WORKS (ORGANIZED CATEGORY TABS + CLEAN UPLOAD UX) */}
        {tab === 'design' && (() => {
          const categoryMeta: Array<{
            id: DesignMoodboardCategory;
            label: string;
            short: string;
            count: number;
          }> = [
            {
              id: 'manipulations',
              label: 'Photo Manipulations',
              short: 'Manipulations',
              count: cms.designMoodboards.filter((i) => i.category === 'manipulations').length,
            },
            {
              id: 'flyers',
              label: 'Flyers & Posters',
              short: 'Flyers & Posters',
              count: cms.designMoodboards.filter((i) => i.category === 'flyers').length,
            },
            {
              id: 'logos',
              label: 'Logos & Identities',
              short: 'Logos',
              count: cms.designMoodboards.filter((i) => i.category === 'logos').length,
            },
          ];
          const activeTargetLabel =
            categoryMeta.find((c) => c.id === designCat)?.label ?? 'Design Works';
          const visibleDesignItems =
            designFilter === 'all'
              ? cms.designMoodboards
              : cms.designMoodboards.filter((i) => i.category === designFilter);

          return (
            <div className="mt-10 space-y-8">
              {/* Step 1: Organized Upload Panel */}
              <div className="border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#CCC9C4] pb-4">
                  <div>
                    <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                      Upload &amp; Organize
                    </span>
                    <h2 className="mt-0.5 text-xl font-medium">Add Design Works</h2>
                  </div>
                  <span className="font-archivo text-[10px] tracking-[0.08em] uppercase text-[#6B6862]">
                    Auto-converts to WebP &amp; extracts palette
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Target Category
                    </label>
                    <select
                      value={designCat}
                      onChange={(e) => {
                        const next = e.target.value as DesignMoodboardCategory;
                        setDesignCat(next);
                      }}
                      className="mt-1.5 w-full border border-[#CCC9C4] bg-[#FFFFFF] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    >
                      {categoryMeta.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Tools Used
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Photoshop · Illustrator"
                      value={designTools}
                      onChange={(e) => setDesignTools(e.target.value)}
                      className="mt-1.5 w-full border border-[#CCC9C4] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                      Project Date
                    </label>
                    <input
                      type="date"
                      aria-label="Design work date"
                      value={designYear}
                      onChange={(e) => setDesignYear(e.target.value)}
                      className="mt-1.5 w-full border border-[#CCC9C4] bg-[#FFFFFF] px-3 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                </div>

                <div
                  onDragOver={(e: DragEvent) => {
                    e.preventDefault();
                    setIsDraggingDesign(true);
                  }}
                  onDragLeave={() => setIsDraggingDesign(false)}
                  onDrop={(e: DragEvent) => {
                    e.preventDefault();
                    setIsDraggingDesign(false);
                    if (e.dataTransfer.files?.length) {
                      void processDesignFiles(e.dataTransfer.files);
                    }
                  }}
                  onClick={() => designInputRef.current?.click()}
                  className={`mt-5 flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-10 text-center transition-colors ${
                    isDraggingDesign
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                      : 'border-[#B8B5B0] bg-[#EFEEEB]/50 hover:border-[#0A0A0A]'
                  }`}
                >
                  <ImagePlus className="h-6 w-6 text-[var(--accent-primary)]" />
                  <p className="mt-3 text-sm font-medium text-[#0A0A0A]">
                    {uploading
                      ? 'Optimizing & extracting colors...'
                      : `Drop images to upload to ${activeTargetLabel}`}
                  </p>
                  <p className="mt-1 text-xs text-[#6B6862]">
                    or click to browse · supports multiple files at once
                  </p>
                  <input
                    ref={designInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        void processDesignFiles(e.target.files);
                      }
                    }}
                  />
                </div>
              </div>

              {/* Step 2: Filterable Gallery Bar */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CCC9C4] pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDesignFilter('all')}
                      className={`border px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                        designFilter === 'all'
                          ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                          : 'border-[#B8B5B0] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A]'
                      }`}
                    >
                      All ({cms.designMoodboards.length})
                    </button>
                    {categoryMeta.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setDesignFilter(cat.id);
                          setDesignCat(cat.id);
                        }}
                        className={`border px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                          designFilter === cat.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                            : 'border-[#B8B5B0] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A]'
                        }`}
                      >
                        {cat.short} ({cat.count})
                      </button>
                    ))}
                  </div>
                  <span className="font-archivo text-[10px] tracking-[0.08em] uppercase text-[#6B6862]">
                    Showing {visibleDesignItems.length} work{visibleDesignItems.length === 1 ? '' : 's'}
                  </span>
                </div>

                {visibleDesignItems.length === 0 ? (
                  <div className="border border-dashed border-[#B8B5B0] bg-[#FFFFFF] px-6 py-14 text-center">
                    <ImagePlus className="mx-auto h-6 w-6 text-[#6B6862]" />
                    <p className="mt-2 text-sm font-medium text-[#0A0A0A]">
                      No design works in this category yet
                    </p>
                    <p className="mt-1 text-xs text-[#6B6862]">
                      Drop images into the upload box above to add your first piece.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {visibleDesignItems.map((item) => (
                      <div key={item.id} className="group border border-[#CCC9C4] bg-[#FFFFFF]">
                        <div className="aspect-[4/3] overflow-hidden bg-[#0D0D0B]">
                          <img
                            src={item.thumbSrc || item.src}
                            alt={item.alt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="space-y-2 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-[#0A0A0A]">
                                {item.title}
                              </div>
                              <div className="mt-0.5 truncate font-archivo text-[10px] uppercase text-[#6B6862]">
                                {item.categoryLabel} · {item.year}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: `Delete "${item.title}"?`,
                                  message: `Remove this ${item.categoryLabel.toLowerCase()} item from your Design Works archive?`,
                                  confirmLabel: 'Delete Item',
                                  onConfirm: () => {
                                    cms.deleteMoodboardItem(item.id);
                                    showToast('Design item removed.');
                                  },
                                })
                              }
                              aria-label={`Delete ${item.title}`}
                              className="shrink-0 p-1 text-[#6B6862] transition-colors hover:text-[var(--accent-primary)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {item.swatches && item.swatches.length > 0 && (
                            <div className="flex items-center gap-1 border-t border-[#CCC9C4]/60 pt-2">
                              {item.swatches.slice(0, 5).map((hex, sIdx) => (
                                <span
                                  key={`${item.id}-sw-${sIdx}`}
                                  title={hex}
                                  style={{ backgroundColor: hex }}
                                  className="h-3 w-3 border border-black/15"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* TAB 4: CASE STUDIES */}
        {tab === 'cases' && (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleAddCaseStudy}
              className="space-y-4 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-6 lg:col-span-5"
            >
              <h2 className="text-xl font-medium">New Case Study</h2>
              <input
                type="text"
                required
                placeholder="Project Title"
                value={caseDraft.title}
                onChange={(e) => setCaseDraft({ ...caseDraft, title: e.target.value })}
                className="w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Subtitle"
                value={caseDraft.subtitle}
                onChange={(e) => setCaseDraft({ ...caseDraft, subtitle: e.target.value })}
                className="w-full border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Client"
                  value={caseDraft.client}
                  onChange={(e) => setCaseDraft({ ...caseDraft, client: e.target.value })}
                  className="border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                />
                <input
                  type="date"
                  aria-label="Case study date"
                  value={caseDraft.year}
                  onChange={(e) => setCaseDraft({ ...caseDraft, year: e.target.value })}
                  className="border border-[#CCC9C4] bg-[#FFFFFF] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Summary"
                value={caseDraft.summary}
                onChange={(e) => setCaseDraft({ ...caseDraft, summary: e.target.value })}
                className="w-full resize-none border border-[#CCC9C4] px-3 py-2 text-sm focus:border-[#0A0A0A] focus:outline-none"
              />
              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]">
                  Cover Image
                </label>
                {caseDraft.coverImage ? (
                  <div className="relative mt-1.5 overflow-hidden border border-[#CCC9C4] bg-[#0D0D0B]">
                    <img
                      src={caseDraft.coverImage}
                      alt="Case study cover preview"
                      className="aspect-[16/9] w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 border-t border-[#CCC9C4] bg-[#FFFFFF] px-3 py-2">
                      <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-emerald-700">
                        Cover ready
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => caseCoverInputRef.current?.click()}
                          className="font-archivo text-[10px] font-medium uppercase text-[#0A0A0A] underline-offset-2 hover:underline"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCaseDraft((prev) => ({ ...prev, coverImage: '' }));
                            if (caseCoverInputRef.current) caseCoverInputRef.current.value = '';
                          }}
                          className="font-archivo text-[10px] font-medium uppercase text-[var(--accent-primary)] underline-offset-2 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e: DragEvent) => {
                      e.preventDefault();
                      setIsDraggingCaseCover(true);
                    }}
                    onDragLeave={() => setIsDraggingCaseCover(false)}
                    onDrop={(e: DragEvent) => {
                      e.preventDefault();
                      setIsDraggingCaseCover(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) void handleCaseCoverUpload(f);
                    }}
                    onClick={() => caseCoverInputRef.current?.click()}
                    className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-4 py-6 text-center transition-colors ${
                      isDraggingCaseCover
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                        : 'border-[#B8B5B0] bg-[#EFEEEB]/50 hover:border-[#0A0A0A]'
                    }`}
                  >
                    <Upload className="h-5 w-5 text-[var(--accent-primary)]" />
                    <span className="mt-2 text-xs font-medium text-[#0A0A0A]">
                      {caseCoverUploading
                        ? 'Optimizing cover image...'
                        : 'Click or drop a cover image'}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#6B6862]">
                      Recommended 16:9 landscape
                    </span>
                  </div>
                )}
                <input
                  ref={caseCoverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleCaseCoverUpload(f);
                  }}
                />
              </div>
              <button type="submit" className="btn-pamidor-dark w-full">
                <Plus className="h-4 w-4" />
                <span>Publish Case Study</span>
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {cms.designProjects.length === 0 ? (
                <div className="flex min-h-[200px] flex-col items-center justify-center border-[1.5px] border-dashed border-[#B8B5B0] bg-[#FFFFFF]/60 p-8 text-center">
                  <span className="font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[#6B6862]">
                    No Case Studies Yet
                  </span>
                  <p className="mt-2 max-w-xs text-xs text-[#6B6862]">
                    Use the form on the left to publish your first case study.
                  </p>
                </div>
              ) : (
              cms.designProjects.map((proj) => (
                <div
                  key={proj.slug}
                  className="flex items-center justify-between gap-4 border-[1.5px] border-[#CCC9C4] bg-[#FFFFFF] p-4"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <img
                      src={proj.coverImage}
                      alt={proj.title}
                      className="h-16 w-24 shrink-0 bg-[#0D0D0B] object-cover"
                    />
                    <div className="min-w-0">
                      <div className="font-archivo text-[10px] font-medium uppercase text-[var(--accent-primary)]">
                        {proj.index} · {proj.category} · {proj.year}
                      </div>
                      <div className="truncate text-base font-medium">{proj.title}</div>
                      <div className="truncate text-xs text-[#6B6862]">{proj.client}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/design/${proj.slug}`}
                      className="border border-[#B8B5B0] px-3 py-1.5 font-archivo text-[10px] uppercase hover:border-[#0A0A0A]"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        requestConfirm({
                          title: `Delete case study "${proj.title}"?`,
                          message:
                            'This permanently removes the case study and its page from your portfolio.',
                          confirmLabel: 'Delete Case Study',
                          onConfirm: () => {
                            cms.deleteDesignProject(proj.slug);
                            showToast('Case study deleted.');
                          },
                        })
                      }
                      aria-label={`Delete case study ${proj.title}`}
                      className="p-2 text-[#6B6862] hover:text-[var(--accent-primary)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )))}
            </div>
          </div>
        )}
      </div>

      {/* Safeguard Confirmation Modal for Reset & Delete Actions */}
      {pendingConfirm && (() => {
        const requiresText = Boolean(pendingConfirm.requireText);
        const canConfirm =
          !requiresText ||
          confirmInput.trim().toUpperCase() === pendingConfirm.requireText?.toUpperCase();

        return (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            onClick={() => {
              setPendingConfirm(null);
              setConfirmInput('');
            }}
          >
            <div
              className="w-full max-w-md border-[1.5px] border-[#0A0A0A] bg-[#FFFFFF] p-6 text-[#0A0A0A] shadow-2xl sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--accent-tint)] text-[var(--accent-primary)]">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Confirm Action
                  </span>
                  <h2
                    id="confirm-modal-title"
                    className="mt-1 text-xl font-medium tracking-[-0.02em] text-[#0A0A0A]"
                  >
                    {pendingConfirm.title}
                  </h2>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#6B6862]">
                {pendingConfirm.message}
              </p>

              {requiresText && (
                <div className="mt-5">
                  <label
                    htmlFor="confirm-reset-input"
                    className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#6B6862]"
                  >
                    Type <strong className="text-[#0A0A0A]">{pendingConfirm.requireText}</strong> to confirm
                  </label>
                  <input
                    id="confirm-reset-input"
                    type="text"
                    autoFocus
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder={pendingConfirm.requireText}
                    className="mt-1.5 w-full border border-[#B8B5B0] px-3 py-2 font-archivo text-sm uppercase tracking-[0.08em] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              )}

              <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setPendingConfirm(null);
                    setConfirmInput('');
                  }}
                  className="border border-[#B8B5B0] bg-transparent px-4 py-2.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[#0A0A0A] transition-colors hover:border-[#0A0A0A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canConfirm}
                  onClick={() => {
                    const action = pendingConfirm.onConfirm;
                    setPendingConfirm(null);
                    setConfirmInput('');
                    action();
                  }}
                  className="border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {pendingConfirm.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
