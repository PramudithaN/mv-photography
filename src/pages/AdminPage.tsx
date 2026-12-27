import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  GripVertical,
  ImagePlus,
  Loader2,
  LogOut,
  Moon,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Shuffle,
  Settings,
  Star,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  usePortfolio,
  type ClientItem,
  type GearItem,
  type PhotoAlbum,
  type SocialLinkItem,
} from '../context/PortfolioContext';
import { useTheme } from '../context/ThemeContext';
import {
  DEFAULT_GEAR,
  GEAR_LINK_OPTIONS,
  GEAR_PART_OPTIONS,
  type GearCameraPartId,
} from '../data/gear';
import {
  blobToDataUrl,
  buildStoragePaths,
  compressImageFile,
  extensionForMime,
  formatBytes,
  isConvertibleImageUrl,
  optimizeImagePair,
  tryConvertExistingToSmallerAvif,
} from '../utils/compressImage';
import { createUuid, isSupabaseConfigured, supabase, uploadMediaBlob } from '../lib/supabase';
import { SocialIcon } from '../components/ui/SocialIcon';
import { runWithConcurrency } from '../utils/uploadQueue';
import { extractPaletteFromBlob } from '../utils/extractPalette';
import type { DesignMoodboardCategory, MoodboardItem } from '../data/designMoodboards';
import type { PhotoItem, PhotographyDivision } from '../types/portfolio';
import { useSeo } from '../utils/seo';

type AdminTab = 'photography' | 'design' | 'settings';
type SettingsSubTab = 'profile' | 'covers' | 'socials' | 'clients' | 'kit';
type DivisionCoverKey = 'design' | 'southframe' | 'minindu';
type ContactSheetPickerRow = 'photos' | 'designs';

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
  requireText?: string;
  onConfirm: () => void;
}

const AUTH_STORAGE_KEY = 'mv_admin_demo_auth';
const DEMO_EMAIL = 'admin@minindu.studio';
const DEMO_PASS = 'minindu2026';

const DIVISION_PRESET_SECTIONS: Record<PhotographyDivision, string[]> = {
  southframe: ['Commercial', 'Events', 'Architecture', 'Products', 'Weddings'],
  minindu: ['Portraits', 'Editorial', 'Street', 'Coastal', 'Nature', 'Graduation'],
};

const DESIGN_TOOL_CHIPS = [
  'Photoshop',
  'Illustrator',
  'After Effects',
  'Premiere Pro',
  'Figma',
  'Lightroom',
] as const;

const DESIGN_CATEGORIES: Array<{
  id: DesignMoodboardCategory;
  label: string;
  short: string;
  hint: string;
  aspect: 'portrait' | 'landscape' | 'square';
  isCustom?: boolean;
}> = [
  {
    id: 'manipulations',
    label: 'Photo Manipulations',
    short: 'Manipulations',
    hint: 'Composites, surreal edits & retouching',
    aspect: 'landscape',
  },
  {
    id: 'flyers',
    label: 'Flyers & Posters',
    short: 'Flyers & Posters',
    hint: 'Event posters, social visuals & print',
    aspect: 'portrait',
  },
  {
    id: 'logos',
    label: 'Logos & Identities',
    short: 'Logos',
    hint: 'Brand marks, emblems & visual identity',
    aspect: 'square',
  },
];

function categoryLabelFor(
  cat: DesignMoodboardCategory,
  customCategories?: Array<{ id: string; title: string }>
): string {
  if (cat === 'flyers') return 'Flyer & Poster';
  if (cat === 'logos') return 'Logo & Identity';
  if (cat === 'manipulations') return 'Photo Manipulation';
  const custom = customCategories?.find((c) => c.id === cat);
  return custom ? custom.title : cat;
}

/**
 * Visual chip picker for Design Sub-Categories / Series within a Design Category.
 */
function DesignSubCategoryPicker({
  value,
  onChange,
  existingSubCategories,
}: {
  value: string;
  onChange: (next: string) => void;
  existingSubCategories: string[];
}) {
  const [addingCustom, setAddingCustom] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const options = Array.from(
    new Set(
      [...existingSubCategories, value]
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  const commitCustom = () => {
    const trimmed = customInput.trim();
    if (trimmed) {
      onChange(trimmed);
      setCustomInput('');
    }
    setAddingCustom(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onChange('')}
          className={`border px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.06em] uppercase transition-colors ${
            !value.trim()
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
              : 'border-[var(--border-rule)] bg-[var(--bg-admin-card)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
          }`}
        >
          General (None)
        </button>
        {options.map((opt) => {
          const active = value.trim().toLowerCase() === opt.toLowerCase();
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(opt)}
              className={`border px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.06em] uppercase transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-rule)] bg-[var(--bg-admin-card)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
              }`}
            >
              {opt}
            </button>
          );
        })}
        {!addingCustom && (
          <button
            type="button"
            onClick={() => setAddingCustom(true)}
            className="inline-flex items-center gap-1 border border-dashed border-[var(--border-medium)] bg-transparent px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.06em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-3 w-3" />
            New Sub-Category
          </button>
        )}
      </div>

      {addingCustom && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={customInput}
            autoFocus
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitCustom();
              }
              if (e.key === 'Escape') {
                setAddingCustom(false);
                setCustomInput('');
              }
            }}
            placeholder="e.g. Jewellery, Cricket, Minimalist"
            className="min-w-[200px] flex-1 border border-[var(--text-primary)] bg-[var(--bg-admin-card)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={commitCustom}
            className="border border-[var(--text-primary)] bg-[var(--text-primary)] px-3 py-1.5 font-archivo text-[10px] font-medium uppercase text-[var(--bg-primary)]"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => {
              setAddingCustom(false);
              setCustomInput('');
            }}
            className="border border-[var(--border-rule)] px-3 py-1.5 font-archivo text-[10px] font-medium uppercase text-[var(--text-secondary)]"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function extractYear(dateStr: string): string {
  const match = /^(\d{4})/.exec(dateStr);
  return match ? match[1] : String(new Date().getFullYear());
}

/**
 * Plain-English visual chip picker for Gallery Filter Sections.
 * Combines existing sections from the gallery with curated presets and allows creating a new section.
 */
function FilterSectionPicker({
  value,
  options,
  onChange,
  compact = false,
}: {
  value: string;
  options: string[];
  onChange: (next: string) => void;
  compact?: boolean;
}) {
  const [addingCustom, setAddingCustom] = useState(false);
  const [customDraft, setCustomDraft] = useState('');

  const uniqueOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const opt of options) {
      const trimmed = opt.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!map.has(key)) map.set(key, trimmed);
    }
    if (value.trim() && !map.has(value.trim().toLowerCase())) {
      map.set(value.trim().toLowerCase(), value.trim());
    }
    return Array.from(map.values());
  }, [options, value]);

  const handleCommitCustom = () => {
    const trimmed = customDraft.trim();
    if (!trimmed) {
      setAddingCustom(false);
      return;
    }
    onChange(trimmed);
    setCustomDraft('');
    setAddingCustom(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {uniqueOptions.map((section) => {
          const active = value.trim().toLowerCase() === section.toLowerCase();
          return (
            <button
              key={section}
              type="button"
              onClick={() => onChange(section)}
              className={`border font-archivo font-medium tracking-[0.06em] transition-colors ${
                compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
              } ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
              }`}
            >
              {section}
            </button>
          );
        })}

        {!addingCustom && (
          <button
            type="button"
            onClick={() => setAddingCustom(true)}
            className={`inline-flex items-center gap-1 border border-dashed border-[var(--border-medium)] bg-transparent font-archivo font-medium tracking-[0.06em] text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] ${
              compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
            }`}
          >
            <Plus className="h-3 w-3" />
            <span>New Section</span>
          </button>
        )}
      </div>

      {addingCustom && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            autoFocus
            placeholder="Type section name (e.g. Fashion, Travel)"
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCommitCustom();
              } else if (e.key === 'Escape') {
                setAddingCustom(false);
                setCustomDraft('');
              }
            }}
            className="flex-1 border border-[var(--border-medium)] bg-[var(--bg-admin-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCommitCustom}
            className="border border-[var(--text-primary)] bg-[var(--text-primary)] px-3 py-1.5 font-archivo text-[10px] font-medium uppercase text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => {
              setAddingCustom(false);
              setCustomDraft('');
            }}
            className="px-2 py-1.5 font-archivo text-[10px] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Clickable software chip picker for Design Works tools.
 */
function ToolChipPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const selectedList = useMemo(
    () =>
      value
        .split(/[·,]/)
        .map((s) => s.trim())
        .filter(Boolean),
    [value]
  );

  const toggleTool = (tool: string) => {
    const exists = selectedList.some((s) => s.toLowerCase() === tool.toLowerCase());
    const next = exists
      ? selectedList.filter((s) => s.toLowerCase() !== tool.toLowerCase())
      : [...selectedList, tool];
    onChange(next.join(' · '));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {DESIGN_TOOL_CHIPS.map((tool) => {
          const active = selectedList.some((s) => s.toLowerCase() === tool.toLowerCase());
          return (
            <button
              key={tool}
              type="button"
              onClick={() => toggleTool(tool)}
              className={`border px-2.5 py-1 font-archivo text-[10px] font-medium tracking-[0.06em] transition-colors ${
                active
                  ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                  : 'border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
              }`}
            >
              {tool}
            </button>
          );
        })}
      </div>
      <input
        type="text"
        placeholder="Or type any other software (e.g. Blender)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
      />
    </div>
  );
}

export function AdminPage() {
  useSeo({
    title: 'Admin Console',
    description: 'Private administration console.',
    path: '/admin',
    robots: 'noindex, nofollow',
  });

  const cms = usePortfolio();
  const { theme, toggleTheme } = useTheme();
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
  const [authMessage, setAuthMessage] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassInput, setNewPassInput] = useState('');

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setAuthed(Boolean(data.session));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setAuthed(false);
        setAuthError('');
        setAuthMessage('');
        return;
      }
      setAuthed(Boolean(session));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Open Photography first by default
  const [tab, setTab] = useState<AdminTab>('photography');
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>('profile');
  const [coverPickerDivision, setCoverPickerDivision] = useState<DivisionCoverKey | null>(null);
  const [uploadingDivisionCover, setUploadingDivisionCover] = useState<DivisionCoverKey | null>(null);
  const [contactSheetPicker, setContactSheetPicker] = useState<ContactSheetPickerRow | null>(null);

  const [toast, setToast] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction | null>(null);
  const [confirmInput, setConfirmInput] = useState('');

  const requestConfirm = (action: ConfirmAction) => {
    setConfirmInput('');
    setPendingConfirm(action);
  };

  // Site settings local draft
  const [siteDraft, setSiteDraft] = useState(cms.site);
  useEffect(() => {
    setSiteDraft(cms.site);
  }, [cms.site]);

  const hasUnsavedProfile =
    siteDraft.brandWordmark !== cms.site.brandWordmark ||
    siteDraft.name !== cms.site.name ||
    siteDraft.email !== cms.site.email ||
    siteDraft.phone !== cms.site.phone ||
    siteDraft.location !== cms.site.location ||
    siteDraft.tagline !== cms.site.tagline ||
    siteDraft.extendedBio !== cms.site.extendedBio;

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
  const [editingGearIndex, setEditingGearIndex] = useState<number | null>(null);
  const [clientLogoUploading, setClientLogoUploading] = useState(false);
  const [authorUploading, setAuthorUploading] = useState(false);
  const [avifMigrating, setAvifMigrating] = useState(false);
  const [avifMigrationStatus, setAvifMigrationStatus] = useState<string>('');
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
  const [dragAlbumId, setDragAlbumId] = useState<string | null>(null);
  const [dragPreviewAlbumIds, setDragPreviewAlbumIds] = useState<string[] | null>(null);
  const [albumName, setAlbumName] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumYear, setAlbumYear] = useState(todayIsoDate);
  const [photoCategory, setPhotoCategory] = useState('Commercial');
  const [albumCategoryMap, setAlbumCategoryMap] = useState<Record<string, string>>({});
  const [albumSearch, setAlbumSearch] = useState('');
  const [showCreateAlbum, setShowCreateAlbum] = useState(false);
  const [showAdvancedCamera, setShowAdvancedCamera] = useState(false);
  const [photoExifCamera, setPhotoExifCamera] = useState('');
  const [photoExifLens, setPhotoExifLens] = useState('');
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Edit Album modal state
  const [editingAlbum, setEditingAlbum] = useState<PhotoAlbum | null>(null);
  const [editAlbumName, setEditAlbumName] = useState('');
  const [editAlbumDesc, setEditAlbumDesc] = useState('');
  const [editAlbumYear, setEditAlbumYear] = useState('');
  const [editAlbumBulkSection, setEditAlbumBulkSection] = useState('');

  // Edit Photo modal state
  const [editingPhoto, setEditingPhoto] = useState<PhotoItem | null>(null);
  const [editPhotoTitle, setEditPhotoTitle] = useState('');
  const [editPhotoCategory, setEditPhotoCategory] = useState('');
  const [editPhotoAlbumId, setEditPhotoAlbumId] = useState('');
  const [editPhotoCamera, setEditPhotoCamera] = useState('');
  const [editPhotoLens, setEditPhotoLens] = useState('');
  const [showEditPhotoCamera, setShowEditPhotoCamera] = useState(false);

  // Design works upload & edit state
  const [designCat, setDesignCat] = useState<DesignMoodboardCategory>('manipulations');
  const [designSubCat, setDesignSubCat] = useState('');
  const [designFilter, setDesignFilter] = useState<'all' | DesignMoodboardCategory>('all');
  const [designSubFilter, setDesignSubFilter] = useState<string>('all');
  const [showDesignUploader, setShowDesignUploader] = useState(false);
  const [showCreateDesignCat, setShowCreateDesignCat] = useState(false);
  const [newDesignCatTitle, setNewDesignCatTitle] = useState('');
  const [newDesignCatDesc, setNewDesignCatDesc] = useState('');
  const [newDesignCatAspect, setNewDesignCatAspect] = useState<'portrait' | 'landscape' | 'square'>('landscape');
  const [designTools, setDesignTools] = useState('Photoshop · Illustrator');
  const [designYear, setDesignYear] = useState(todayIsoDate);
  const [isDraggingDesign, setIsDraggingDesign] = useState(false);
  const designInputRef = useRef<HTMLInputElement | null>(null);

  const [editingDesign, setEditingDesign] = useState<MoodboardItem | null>(null);
  const [editDesignTitle, setEditDesignTitle] = useState('');
  const [editDesignCat, setEditDesignCat] = useState<DesignMoodboardCategory>('manipulations');
  const [editDesignSubCat, setEditDesignSubCat] = useState('');
  const [editDesignTools, setEditDesignTools] = useState('');
  const [editDesignYear, setEditDesignYear] = useState('');
  const [editDesignNotes, setEditDesignNotes] = useState('');

  // Bulk categorize already-uploaded design works
  const [designSelectMode, setDesignSelectMode] = useState(false);
  const [selectedDesignIds, setSelectedDesignIds] = useState<string[]>([]);
  const [bulkDesignCat, setBulkDesignCat] = useState<DesignMoodboardCategory>('manipulations');
  const [bulkDesignSubCat, setBulkDesignSubCat] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pendingConfirm) {
        setPendingConfirm(null);
        setConfirmInput('');
      } else if (editingAlbum) {
        setEditingAlbum(null);
      } else if (editingPhoto) {
        setEditingPhoto(null);
      } else if (editingDesign) {
        setEditingDesign(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingConfirm, editingAlbum, editingPhoto, editingDesign]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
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
      setAuthError('Invalid email or password. Use the demo credentials shown below.');
    }
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthed(false);
    setRecoveryMode(false);
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setAuthMessage('');
    const email = emailInput.trim();
    if (!email) {
      setAuthError('Enter your admin email above first.');
      return;
    }
    if (!supabase) {
      setAuthError('Password reset is only available in Live Studio Manager mode.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthMessage('Password reset email sent. Check your inbox.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    if (!supabase) return;
    if (newPassInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassInput });
      if (error) {
        setAuthError(error.message);
      } else {
        setNewPassInput('');
        setRecoveryMode(false);
        setAuthed(true);
        setSiteDraft(cms.site);
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveSite = (e: FormEvent) => {
    e.preventDefault();
    cms.updateSite(siteDraft);
    showToast('Profile & bio saved to your live website.');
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
      showToast('Social link updated.');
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
          `site/client-${Date.now()}.${extensionForMime(result.thumb.mimeType)}`,
          result.thumb.blob,
          result.thumb.blob.type || 'image/webp'
        );
      } else {
        logoUrl = await compressImageFile(file, 480, 0.85);
      }
      setNewClient((prev) => ({ ...prev, logo: logoUrl }));
      showToast(editingClientIndex !== null ? 'Logo ready. Click Save.' : 'Logo ready. Click Add.');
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
      showToast('Client updated.');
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

  const handleSaveGear = () => {
    if (!newGear.title.trim()) return;
    const linkOpt =
      GEAR_LINK_OPTIONS.find((opt) => opt.to === newGear.linkTo) || GEAR_LINK_OPTIONS[0];
    const items = newGear.itemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const baseGear = siteDraft.gear ?? [];

    if (editingGearIndex !== null && baseGear[editingGearIndex]) {
      const existing = baseGear[editingGearIndex];
      const updated: GearItem = {
        ...existing,
        code: newGear.code.trim().toUpperCase() || existing.code,
        title: newGear.title.trim(),
        subtitle: newGear.subtitle.trim() || 'Production equipment & tools',
        items,
        linkLabel: linkOpt.label,
        linkTo: linkOpt.to,
        cameraPart: newGear.cameraPart,
      };
      const nextGear = baseGear.map((g, i) => (i === editingGearIndex ? updated : g));
      setSiteDraft({ ...siteDraft, gear: nextGear });
      cms.updateSite({ gear: nextGear });
      setEditingGearIndex(null);
      setNewGear({
        code: '',
        title: '',
        subtitle: '',
        itemsText: '',
        linkTo: GEAR_LINK_OPTIONS[0].to,
        cameraPart: 'cam-front-lens',
      });
      showToast('Kit card updated.');
      return;
    }

    const nextIndex = String(baseGear.length + 1).padStart(2, '0');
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
    const nextGear = [...baseGear, entry];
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
    showToast('Kit card added.');
  };

  const handleStartEditGear = (index: number) => {
    const target = (siteDraft.gear ?? [])[index];
    if (!target) return;
    setEditingGearIndex(index);
    setNewGear({
      code: target.code,
      title: target.title,
      subtitle: target.subtitle,
      itemsText: target.items.join(', '),
      linkTo: target.linkTo,
      cameraPart: target.cameraPart,
    });
  };

  const handleCancelEditGear = () => {
    setEditingGearIndex(null);
    setNewGear({
      code: '',
      title: '',
      subtitle: '',
      itemsText: '',
      linkTo: GEAR_LINK_OPTIONS[0].to,
      cameraPart: 'cam-front-lens',
    });
  };

  const handleDeleteGear = (index: number) => {
    const nextGear = (siteDraft.gear ?? []).filter((_, i) => i !== index);
    setSiteDraft({ ...siteDraft, gear: nextGear });
    cms.updateSite({ gear: nextGear });
    if (editingGearIndex === index) {
      handleCancelEditGear();
    } else if (editingGearIndex !== null && index < editingGearIndex) {
      setEditingGearIndex(editingGearIndex - 1);
    }
    showToast('Kit card removed.');
  };

  const handleRestoreDefaultGear = () => {
    setSiteDraft({ ...siteDraft, gear: DEFAULT_GEAR });
    cms.updateSite({ gear: DEFAULT_GEAR });
    handleCancelEditGear();
    showToast('Restored default 4 kit cards.');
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
            const { thumbPath, displayPath } = buildStoragePaths(
              photoDivision,
              targetAlbumId,
              photoId,
              extensionForMime(result.thumb.mimeType),
              extensionForMime(result.display.mimeType)
            );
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
            category: photoCategory.trim() || (photoDivision === 'southframe' ? 'Commercial' : 'Editorial'),
            clientOrSeries:
              photoDivision === 'southframe' ? cms.site.studioName : cms.site.personalPhotoName,
            src: displayUrl,
            thumbSrc: thumbUrl,
            alt: cleanTitle,
            aspect: result.aspect,
            description: '',
            exif: {
              camera: result.exif.camera || photoExifCamera.trim(),
              lens: result.exif.lens || photoExifLens.trim(),
              focalLength: result.exif.focalLength || '',
              aperture: result.exif.aperture || '',
              shutter: result.exif.shutter || '',
              iso: result.exif.iso || '',
              location: result.exif.location || '',
              year: result.exif.year || '',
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
                    error: err instanceof Error ? err.message : 'Upload failed',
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
        showToast(`Upload stopped. ${succeeded} photo${succeeded === 1 ? '' : 's'} saved.`);
      } else if (succeeded > 0) {
        showToast(`Added ${succeeded} photo${succeeded === 1 ? '' : 's'} to your gallery.`);
        window.setTimeout(() => {
          setUploadQueue((prev) => (prev.some((q) => q.status !== 'done') ? prev : []));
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
      const customCats = cms.site.designSettings?.customCategories ?? [];
      const catLabel = categoryLabelFor(designCat, customCats);
      const customCatObj = customCats.find((c) => c.id === designCat);
      const resolvedAspect: 'portrait' | 'landscape' | 'square' =
        customCatObj?.aspect ??
        (designCat === 'flyers' ? 'portrait' : designCat === 'logos' ? 'square' : 'landscape');
      const uploaded: MoodboardItem[] = [];

      const controller = new AbortController();
      await runWithConcurrency(list, 3, controller.signal, async (file, i) => {
        const result = await optimizeImagePair(file);
        const itemId = isSupabaseConfigured ? createUuid() : `${designCat}-${Date.now()}-${i}`;
        let thumbUrl: string;
        let displayUrl: string;
        if (supabase) {
          const { thumbPath, displayPath } = buildStoragePaths(
            'design',
            designCat,
            itemId,
            extensionForMime(result.thumb.mimeType),
            extensionForMime(result.display.mimeType)
          );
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
          subCategory: designSubCat.trim() || undefined,
          tools: designTools || 'Photoshop',
          year: extractYear(designYear),
          src: displayUrl,
          thumbSrc: thumbUrl,
          alt: cleanTitle,
          aspect: resolvedAspect,
          notes: `${catLabel} piece.`,
          swatches: extractedSwatches.length > 0 ? extractedSwatches : ['#0A0A0A', '#D12424', '#EFEEEB'],
        });
      });

      cms.addMoodboardItems(uploaded);
      showToast(`Added ${uploaded.length} design work${uploaded.length > 1 ? 's' : ''}.`);
    } catch {
      showToast('Could not upload design images.');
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
      description: albumDesc.trim() || 'Photo collection.',
      year: extractYear(albumYear),
    });
    setSelectedAlbumId(newId);
    setAlbumName('');
    setAlbumDesc('');
    setShowCreateAlbum(false);
    showToast(`Created album "${albumName.trim()}".`);
  };

  const openEditAlbumModal = (alb: PhotoAlbum) => {
    setEditingAlbum(alb);
    setEditAlbumName(alb.name);
    setEditAlbumDesc(alb.description || '');
    setEditAlbumYear(alb.year || String(new Date().getFullYear()));
    const firstPhotoInAlbum = activePhotos.find((p) => p.albumId === alb.id);
    setEditAlbumBulkSection(firstPhotoInAlbum?.category || photoCategory);
  };

  const handleSaveEditAlbum = (e: FormEvent) => {
    e.preventDefault();
    if (!editingAlbum || !editAlbumName.trim()) return;
    cms.updateAlbum(editingAlbum.id, {
      name: editAlbumName.trim(),
      description: editAlbumDesc.trim() || 'Photo collection.',
      year: extractYear(editAlbumYear) || editAlbumYear.trim() || String(new Date().getFullYear()),
    });
    showToast(`Updated album "${editAlbumName.trim()}".`);
    setEditingAlbum(null);
  };

  const handleApplyBulkSectionToAlbum = () => {
    if (!editingAlbum || !editAlbumBulkSection.trim()) return;
    cms.updateAlbumPhotosCategory(photoDivision, editingAlbum.id, editAlbumBulkSection.trim());
    setPhotoCategory(editAlbumBulkSection.trim());
    showToast(`Moved all photos in "${editingAlbum.name}" to "${editAlbumBulkSection.trim()}".`);
  };

  const openEditPhotoModal = (photo: PhotoItem) => {
    setEditingPhoto(photo);
    setEditPhotoTitle(photo.title);
    setEditPhotoCategory(photo.category);
    setEditPhotoAlbumId(photo.albumId || '');
    setEditPhotoCamera(photo.exif.camera || '');
    setEditPhotoLens(photo.exif.lens || '');
    setShowEditPhotoCamera(false);
  };

  const handleSaveEditPhoto = (e: FormEvent) => {
    e.preventDefault();
    if (!editingPhoto || !editPhotoTitle.trim()) return;
    cms.updatePhoto(photoDivision, editingPhoto.id, {
      title: editPhotoTitle.trim(),
      alt: editPhotoTitle.trim(),
      category: editPhotoCategory.trim() || editingPhoto.category,
      albumId: editPhotoAlbumId || undefined,
      exif: {
        ...editingPhoto.exif,
        camera: editPhotoCamera.trim(),
        lens: editPhotoLens.trim(),
      },
    });
    showToast(`Updated "${editPhotoTitle.trim()}".`);
    setEditingPhoto(null);
  };

  const openEditDesignModal = (item: MoodboardItem) => {
    setEditingDesign(item);
    setEditDesignTitle(item.title);
    setEditDesignCat(item.category);
    setEditDesignSubCat(item.subCategory || '');
    setEditDesignTools(item.tools || '');
    setEditDesignYear(item.year || String(new Date().getFullYear()));
    setEditDesignNotes(item.notes || '');
  };

  const handleSaveEditDesign = (e: FormEvent) => {
    e.preventDefault();
    if (!editingDesign || !editDesignTitle.trim()) return;
    const customCats = cms.site.designSettings?.customCategories ?? [];
    const customCatObj = customCats.find((c) => c.id === editDesignCat);
    const resolvedAspect: 'portrait' | 'landscape' | 'square' =
      customCatObj?.aspect ??
      (editDesignCat === 'flyers' ? 'portrait' : editDesignCat === 'logos' ? 'square' : 'landscape');
    cms.updateMoodboardItem(editingDesign.id, {
      title: editDesignTitle.trim(),
      alt: editDesignTitle.trim(),
      category: editDesignCat,
      categoryLabel: categoryLabelFor(editDesignCat, customCats),
      subCategory: editDesignSubCat.trim() || undefined,
      aspect: resolvedAspect,
      tools: editDesignTools.trim() || 'Photoshop',
      year: editDesignYear.trim() || editingDesign.year,
      notes: editDesignNotes.trim(),
    });
    showToast(`Updated "${editDesignTitle.trim()}".`);
    setEditingDesign(null);
  };

  const activePhotos = photoDivision === 'southframe' ? cms.southframePhotos : cms.mininduPhotos;
  const divisionAlbums = cms.albums.filter((a) => a.division === photoDivision);
  const displayedAlbums = useMemo(() => {
    if (!dragPreviewAlbumIds) return divisionAlbums;
    const map = new Map(divisionAlbums.map((a) => [a.id, a]));
    const ordered = dragPreviewAlbumIds.map((id) => map.get(id)).filter((a): a is PhotoAlbum => Boolean(a));
    return ordered.length === divisionAlbums.length ? ordered : divisionAlbums;
  }, [divisionAlbums, dragPreviewAlbumIds]);

  const commitAlbumDragOrder = () => {
    if (dragPreviewAlbumIds) {
      const currentIds = divisionAlbums.map((a) => a.id);
      const changed = dragPreviewAlbumIds.some((id, idx) => id !== currentIds[idx]);
      if (changed) {
        cms.reorderAlbums(photoDivision, dragPreviewAlbumIds);
        showToast('Album placement updated.');
      }
    }
    setDragAlbumId(null);
    setDragPreviewAlbumIds(null);
  };
  const currentAlbum =
    divisionAlbums.find((a) => a.id === selectedAlbumId) || divisionAlbums[0] || null;
  const currentAlbumId = currentAlbum?.id || '';
  const visiblePhotos =
    selectedAlbumId === '__all__' || !currentAlbum
      ? activePhotos
      : activePhotos.filter((p) => p.albumId === currentAlbum.id);

  // Keep Step 2 filter section synced uniquely per selected album & division
  useEffect(() => {
    const fallback = photoDivision === 'southframe' ? 'Commercial' : 'Portraits';
    if (!currentAlbumId || selectedAlbumId === '__all__') {
      const key = `__all__:${photoDivision}`;
      setPhotoCategory(albumCategoryMap[key] || fallback);
      return;
    }
    const existingAlbumCat = activePhotos.find((p) => p.albumId === currentAlbumId)?.category;
    setPhotoCategory(albumCategoryMap[currentAlbumId] || existingAlbumCat || fallback);
  }, [currentAlbumId, selectedAlbumId, photoDivision, activePhotos, albumCategoryMap]);

  const handleSelectAlbumSection = (nextSection: string) => {
    const clean = nextSection.trim();
    if (!clean) return;
    setPhotoCategory(clean);
    if (!currentAlbumId || selectedAlbumId === '__all__') {
      setAlbumCategoryMap((prev) => ({ ...prev, [`__all__:${photoDivision}`]: clean }));
      return;
    }
    setAlbumCategoryMap((prev) => ({ ...prev, [currentAlbumId]: clean }));
    const hasPhotosInAlbum = activePhotos.some((p) => p.albumId === currentAlbumId);
    if (hasPhotosInAlbum) {
      cms.updateAlbumPhotosCategory(photoDivision, currentAlbumId, clean);
      showToast(`Saved "${currentAlbum?.name || 'album'}" under "${clean}".`);
    }
  };
  // Dynamic Filter Section options for the active division (existing + curated presets)
  const divisionSectionOptions = useMemo(() => {
    const existing = activePhotos.map((p) => p.category).filter(Boolean);
    return [...existing, ...DIVISION_PRESET_SECTIONS[photoDivision]];
  }, [activePhotos, photoDivision]);

  // Sign-in gate
  if (!authed) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-6 py-24 text-[var(--text-primary)]">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="fixed right-6 top-6 inline-flex h-10 items-center gap-2 border border-[var(--border-medium)] bg-[var(--bg-admin-card)] px-3 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <div className="w-full max-w-md border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-8 sm:p-10">
          <span className="inline-flex items-center gap-2 font-archivo text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
            <span className="h-1.5 w-1.5 bg-emerald-500" />
            {isSupabaseConfigured ? 'Live Studio Manager' : 'Preview Mode'}
          </span>
          <h1 className="mt-3 text-3xl font-medium tracking-[-0.025em] text-[var(--text-primary)]">
            Welcome back<span className="text-[var(--accent-primary)]">.</span>
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Sign in to upload albums, organize gallery sections, and update your website.
          </p>

          {recoveryMode ? (
            <form onSubmit={handleUpdatePassword} className="mt-8 space-y-5">
              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassInput}
                  onChange={(e) => setNewPassInput(e.target.value)}
                  placeholder="Enter new password (min 6 chars)"
                  className="mt-1.5 w-full border-b border-[var(--border-rule)] bg-transparent py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>

              {authError && <p className="text-xs font-medium text-[var(--accent-primary)]">{authError}</p>}

              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-60"
              >
                {authSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{authSubmitting ? 'Updating...' : 'Update Password'}</span>
                {!authSubmitting && <ArrowRight className="pamidor-arrow h-4 w-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="mt-1.5 w-full border-b border-[var(--border-rule)] bg-transparent py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                    Password
                  </label>
                  {isSupabaseConfigured && (
                    <button
                      type="button"
                      disabled={authSubmitting}
                      onClick={handleForgotPassword}
                      className="font-archivo text-[10px] font-medium tracking-[0.06em] uppercase text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)] disabled:opacity-60"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Enter password"
                  className="mt-1.5 w-full border-b border-[var(--border-rule)] bg-transparent py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>

              {authError && <p className="text-xs font-medium text-[var(--accent-primary)]">{authError}</p>}
              {authMessage && <p className="text-xs font-medium text-emerald-500">{authMessage}</p>}

              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-60"
              >
                {authSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{authSubmitting ? 'Signing in...' : 'Open Studio Manager'}</span>
                {!authSubmitting && <ArrowRight className="pamidor-arrow h-4 w-4" />}
              </button>
            </form>
          )}

          {!isSupabaseConfigured && (
            <div className="mt-6 border-t border-[var(--border-rule)] pt-4 font-archivo text-[11px] text-[var(--text-secondary)]">
              <div>
                Demo Email: <strong className="text-[var(--text-primary)]">{DEMO_EMAIL}</strong>
              </div>
              <div className="mt-0.5">
                Demo Password: <strong className="text-[var(--text-primary)]">{DEMO_PASS}</strong>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] pt-10 pb-24 text-[var(--text-primary)] sm:pt-14">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16">
        {/* Clean Friendly Admin Top Header */}
        <header className="flex flex-col justify-between gap-5 border-b-[1.5px] border-[var(--border-rule)] pb-6 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-2 font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--text-secondary)]">
              <span
                className={`h-2 w-2 rounded-full ${
                  cms.isSupabaseEnabled ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {cms.isSupabaseEnabled ? 'Live Website Connected' : 'Local Preview Mode'}
            </span>
            <h1 className="mt-2 text-2xl font-medium tracking-[-0.03em] sm:text-4xl">
              Studio Manager
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
              Upload photos, organize albums, and update your portfolio anytime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 border border-[var(--border-medium)] bg-transparent px-3 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 border border-[var(--border-medium)] bg-transparent px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
            >
              <span>View Live Website</span>
              <ArrowRight className="pamidor-arrow h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3.5 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        {/* Primary Tabs (Photography First) */}
        <nav aria-label="Studio sections" className="mt-7 flex flex-wrap gap-2 border-b-[1.5px] border-[var(--border-rule)] pb-5">
          {(
            [
              {
                id: 'photography',
                label: cms.isLoading
                  ? 'Photography (...)'
                  : `Photography (${cms.southframePhotos.length + cms.mininduPhotos.length})`,
                icon: Camera,
              },
              {
                id: 'design',
                label: cms.isLoading
                  ? 'Design Works (...)'
                  : `Design Works (${cms.designMoodboards.length})`,
                icon: Palette,
              },
              {
                id: 'settings',
                label: 'Website & Profile',
                icon: Settings,
              },
            ] as Array<{ id: AdminTab; label: string; icon: typeof Camera }>
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 border px-4 py-2.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase transition-colors ${
                  tab === item.id
                    ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                    : 'border-[var(--border-medium)] bg-transparent text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Full Admin Content Loader while syncing */}
        {cms.isLoading ? (
          <div className="mt-8 space-y-6" role="status" aria-live="polite" aria-label="Loading studio content">
            <div className="flex flex-col items-center justify-center border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-6 py-14 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--accent-primary)]" />
              <h2 className="mt-4 text-lg font-medium tracking-[-0.01em] text-[var(--text-primary)]">
                Loading Studio Content
              </h2>
              <p className="mt-1.5 max-w-md text-xs text-[var(--text-secondary)]">
                Syncing your albums, photos, design works, and website settings from the archive...
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={`admin-skel-${idx}`}
                  className="border border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-3"
                >
                  <div className="aspect-[4/3] w-full animate-pulse bg-[var(--bg-admin-subtle)]" />
                  <div className="mt-3 h-3 w-2/3 animate-pulse bg-[var(--bg-admin-subtle)]" />
                  <div className="mt-2 h-2.5 w-1/2 animate-pulse bg-[var(--bg-admin-subtle)]" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* ================================================================
                TAB 1: PHOTOGRAPHY ALBUMS & BULK UPLOAD (DEFAULT TAB)
               ================================================================ */}
        {tab === 'photography' && (
          <div className="mt-8 space-y-10">
            {/* Gallery Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['southframe', 'minindu'] as PhotographyDivision[]).map((div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => {
                      setPhotoDivision(div);
                      setSelectedAlbumId('');
                      setAlbumSearch('');
                      setPhotoCategory(div === 'southframe' ? 'Commercial' : 'Portraits');
                    }}
                    className={`border px-4 py-2.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase transition-colors ${
                      photoDivision === div
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-medium)] bg-[var(--bg-admin-card)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                    }`}
                  >
                    {div === 'southframe' ? 'Southframes Studio' : 'Minindu Vithanage Photography'}
                  </button>
                ))}
              </div>
              <span className="font-archivo text-[11px] tracking-[0.06em] uppercase text-[var(--text-secondary)]">
                {divisionAlbums.length} album{divisionAlbums.length === 1 ? '' : 's'} · {activePhotos.length} photo{activePhotos.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Step 1: Albums Selector, Editor & Creator */}
              <div className="space-y-3.5 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-4 sm:p-5 lg:col-span-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                      Step 1
                    </span>
                    <h2 className="mt-0.5 text-lg font-medium">Choose or Create Album</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Drag or use arrows to reorder placement on the site.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateAlbum((v) => !v)}
                    className={`inline-flex shrink-0 items-center gap-1.5 border px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                      showCreateAlbum
                        ? 'border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)]'
                        : 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white'
                    }`}
                  >
                    {showCreateAlbum ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                    <span>{showCreateAlbum ? 'Close' : 'New Album'}</span>
                  </button>
                </div>

                {/* Collapsible Create New Album Form */}
                {showCreateAlbum && (
                  <form
                    onSubmit={handleCreateAlbum}
                    className="space-y-3 border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)]/60 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-primary)]">
                        Create New Album
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {photoDivision === 'southframe' ? 'Southframes' : 'Personal'}
                      </span>
                    </div>
                    <div>
                      <label className="mb-1 block font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                        Album Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Galle Fort Shoot"
                        value={albumName}
                        onChange={(e) => setAlbumName(e.target.value)}
                        className="w-full border border-[var(--border-rule)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <div className="sm:col-span-7">
                        <label className="mb-1 block font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                          Description
                        </label>
                        <input
                          type="text"
                          placeholder="Optional short note"
                          value={albumDesc}
                          onChange={(e) => setAlbumDesc(e.target.value)}
                          className="w-full border border-[var(--border-rule)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="mb-1 block font-archivo text-[9px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                          Shoot Date
                        </label>
                        <input
                          type="date"
                          aria-label="Album date"
                          value={albumYear}
                          onChange={(e) => setAlbumYear(e.target.value)}
                          className="w-full border border-[var(--border-rule)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={!albumName.trim()}
                      className="inline-flex w-full items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-all duration-200 hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Create &amp; Select Album</span>
                    </button>
                  </form>
                )}

                {/* Quick search when there are many albums */}
                {divisionAlbums.length > 4 && (
                  <input
                    type="search"
                    value={albumSearch}
                    onChange={(e) => setAlbumSearch(e.target.value)}
                    placeholder={`Filter ${divisionAlbums.length} albums...`}
                    aria-label="Filter albums"
                    className="w-full border border-[var(--border-rule)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                )}

                <button
                  type="button"
                  onClick={() => setSelectedAlbumId('__all__')}
                  className={`flex w-full items-center justify-between border px-3.5 py-2 text-left transition-colors ${
                    selectedAlbumId === '__all__'
                      ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                      : 'border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                  }`}
                >
                  <span className="font-archivo text-[11px] font-medium tracking-[0.08em] uppercase">
                    All Photos in {photoDivision === 'southframe' ? 'Southframes' : 'Personal'}
                  </span>
                  <span
                    className={`font-archivo text-[10px] ${
                      selectedAlbumId === '__all__' ? 'opacity-80' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {activePhotos.length}
                  </span>
                </button>

                {/* Scrollable Album Cards so photo grid stays immediately reachable */}
                <div
                  data-lenis-prevent
                  className="max-h-[268px] space-y-2 overflow-y-auto pr-1"
                >
                  {displayedAlbums
                    .filter((alb) =>
                      !albumSearch.trim()
                        ? true
                        : alb.name.toLowerCase().includes(albumSearch.trim().toLowerCase())
                    )
                    .map((alb, idx) => {
                    const albumPhotos = activePhotos.filter((p) => p.albumId === alb.id);
                    const coverPhoto =
                      albumPhotos.find((p) => p.id === alb.coverPhotoId) || albumPhotos[0];
                    const isSelected = selectedAlbumId !== '__all__' && currentAlbumId === alb.id;
                    const isDragged = dragAlbumId === alb.id;
                    const isFiltering = Boolean(albumSearch.trim());

                    return (
                      <div
                        key={alb.id}
                        draggable={!isFiltering}
                        onDragStart={(e) => {
                          if (isFiltering) return;
                          setDragAlbumId(alb.id);
                          setDragPreviewAlbumIds(divisionAlbums.map((a) => a.id));
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragOver={(e) => {
                          if (isFiltering) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (!dragAlbumId || dragAlbumId === alb.id) return;
                          setDragPreviewAlbumIds((prev) => {
                            const base = prev ?? divisionAlbums.map((a) => a.id);
                            const from = base.indexOf(dragAlbumId);
                            const to = base.indexOf(alb.id);
                            if (from === -1 || to === -1 || from === to) return prev;
                            const next = [...base];
                            const [moved] = next.splice(from, 1);
                            if (!moved) return prev;
                            next.splice(to, 0, moved);
                            return next;
                          });
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          commitAlbumDragOrder();
                        }}
                        onDragEnd={commitAlbumDragOrder}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedAlbumId(alb.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedAlbumId(alb.id);
                          }
                        }}
                        className={`flex cursor-pointer items-center gap-2.5 border p-2 transition-all duration-200 ease-out ${
                          isDragged
                            ? 'scale-[0.985] border-[var(--accent-primary)] bg-[var(--accent-tint)] opacity-70 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-[var(--accent-primary)]/40'
                            : isSelected
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                              : 'border-[var(--border-rule)] bg-[var(--bg-admin-card)] hover:border-[var(--text-primary)]'
                        }`}
                      >
                        {!isFiltering && (
                          <GripVertical
                            className="h-4 w-4 shrink-0 cursor-grab text-[var(--text-secondary)] active:cursor-grabbing"
                            aria-hidden="true"
                          />
                        )}
                        <div className="h-10 w-14 shrink-0 overflow-hidden bg-[var(--bg-primary)]">
                          {coverPhoto ? (
                            <img
                              src={coverPhoto.thumbSrc || coverPhoto.src}
                              alt={alb.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
                              <FolderOpen className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                              {alb.name}
                            </span>
                            {isSelected && (
                              <span className="shrink-0 bg-[var(--accent-primary)] px-1.5 py-0.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-white">
                                Selected
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-[var(--text-secondary)]">
                            {albumPhotos.length} photo{albumPhotos.length === 1 ? '' : 's'} · {alb.year}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          {!isFiltering && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const next = divisionAlbums.map((a) => a.id);
                                  const [moved] = next.splice(idx, 1);
                                  if (moved) {
                                    next.splice(idx - 1, 0, moved);
                                    cms.reorderAlbums(photoDivision, next);
                                    showToast('Album placement updated.');
                                  }
                                }}
                                title={`Move "${alb.name}" up`}
                                aria-label={`Move album ${alb.name} up`}
                                className="p-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-25"
                              >
                                <ChevronUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === displayedAlbums.length - 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const next = divisionAlbums.map((a) => a.id);
                                  const [moved] = next.splice(idx, 1);
                                  if (moved) {
                                    next.splice(idx + 1, 0, moved);
                                    cms.reorderAlbums(photoDivision, next);
                                    showToast('Album placement updated.');
                                  }
                                }}
                                title={`Move "${alb.name}" down`}
                                aria-label={`Move album ${alb.name} down`}
                                className="p-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-25"
                              >
                                <ChevronDown className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditAlbumModal(alb);
                            }}
                            title={`Edit "${alb.name}"`}
                            aria-label={`Edit album ${alb.name}`}
                            className="p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              requestConfirm({
                                title: `Delete album "${alb.name}"?`,
                                message:
                                  'This removes the album folder. Your photos inside will stay safe in your gallery.',
                                confirmLabel: 'Delete Album',
                                onConfirm: () => {
                                  cms.deleteAlbum(alb.id);
                                  if (selectedAlbumId === alb.id) setSelectedAlbumId('');
                                  showToast('Album deleted.');
                                },
                              });
                            }}
                            title={`Delete "${alb.name}"`}
                            aria-label={`Delete album ${alb.name}`}
                            className="p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Friendly Bulk Uploader */}
              <div className="space-y-5 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-5 sm:p-6 lg:col-span-7">
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Step 2
                  </span>
                  <h2 className="mt-0.5 text-xl font-medium">
                    Upload Photos to{' '}
                    <span className="text-[var(--accent-primary)]">
                      {currentAlbum ? currentAlbum.name : 'Gallery'}
                    </span>
                  </h2>
                </div>

                {/* Plain-English Gallery Filter Section Picker */}
                <div className="space-y-2 border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-primary)]">
                      Gallery Filter Section
                    </label>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Selected: <strong className="text-[var(--accent-primary)]">{photoCategory}</strong>
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Choose which filter tab these photos appear under on your website.
                  </p>
                  <div className="pt-1">
                    <FilterSectionPicker
                      value={photoCategory}
                      options={divisionSectionOptions}
                      onChange={handleSelectAlbumSection}
                    />
                  </div>
                </div>

                {/* Drag & Drop Upload Box (Zero technical jargon) */}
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
                  className={`flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-7 text-center transition-colors ${
                    isDraggingPhoto
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                      : 'border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] hover:border-[var(--text-primary)]'
                  }`}
                >
                  {uploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-primary)]" />
                  ) : (
                    <Upload className="h-6 w-6 text-[var(--accent-primary)]" />
                  )}
                  <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                    {uploading
                      ? 'Uploading & preparing your photos...'
                      : `Drop photos here to add to ${currentAlbum ? `"${currentAlbum.name}"` : 'gallery'}`}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Or click to choose multiple photos · Automatically optimized for fast loading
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

                {/* Collapsed Advanced Camera & Lens Settings */}
                <div className="border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)]">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedCamera((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    <span>Optional: Default camera &amp; lens (auto-detected from photos)</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        showAdvancedCamera ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {showAdvancedCamera && (
                    <div className="space-y-3 border-t border-[var(--border-rule)] px-4 py-4">
                      <p className="text-xs text-[var(--text-secondary)]">
                        Your camera and lens details are read automatically from each photo file. Only edit these if you upload screenshots or edited files without camera info.
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                            Default Camera
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Sony A7 IV"
                            value={photoExifCamera}
                            onChange={(e) => setPhotoExifCamera(e.target.value)}
                            className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                            Default Lens
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 50mm f/1.4 GM"
                            value={photoExifLens}
                            onChange={(e) => setPhotoExifLens(e.target.value)}
                            className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Upload Progress Queue */}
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
                    <div className="space-y-2.5 border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)]">
                          Uploading: {doneCount} of {totalCount} done
                          {failedCount > 0 ? ` · ${failedCount} failed` : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          {optimizedTotal > 0 && (
                            <span className="font-archivo text-[10px] text-[var(--text-secondary)]">
                              {formatBytes(originalTotal)} → {formatBytes(optimizedTotal)}
                            </span>
                          )}
                          {uploading ? (
                            <button
                              type="button"
                              onClick={handleCancelUpload}
                              className="inline-flex items-center gap-1 border border-[var(--border-medium)] bg-[var(--bg-admin-card)] px-2 py-1 font-archivo text-[10px] uppercase text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                            >
                              <X className="h-3 w-3" />
                              Stop
                            </button>
                          ) : (
                            <>
                              {failedCount > 0 && (
                                <button
                                  type="button"
                                  onClick={handleRetryFailed}
                                  className="inline-flex items-center gap-1 border border-[var(--text-primary)] bg-[var(--text-primary)] px-2 py-1 font-archivo text-[10px] uppercase text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Retry Failed
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setUploadQueue([])}
                                className="px-1.5 py-1 font-archivo text-[10px] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                              >
                                Clear
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden bg-[var(--border-rule)]">
                        <div
                          className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div
                        data-lenis-prevent
                        className="max-h-36 space-y-1 overflow-y-auto pr-1 text-[11px]"
                      >
                        {uploadQueue.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-2">
                            <span className="truncate text-[var(--text-primary)]">{item.file.name}</span>
                            <span
                              className={`shrink-0 font-archivo text-[10px] uppercase ${
                                item.status === 'done'
                                  ? 'text-emerald-500'
                                  : item.status === 'error' || item.status === 'cancelled'
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {item.status === 'done'
                                ? 'Saved'
                                : item.status === 'optimizing'
                                  ? 'Uploading...'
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

            {/* Filtered Album Photos Grid */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-rule)] pb-3">
                <div>
                  <h3 className="text-lg font-medium">
                    {selectedAlbumId === '__all__' || !currentAlbum
                      ? `All ${photoDivision === 'southframe' ? 'Southframes' : 'Minindu'} Photos`
                      : currentAlbum.name}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {visiblePhotos.length} photo{visiblePhotos.length === 1 ? '' : 's'}
                    {currentAlbum && selectedAlbumId !== '__all__'
                      ? ' · Click the star to pick the album cover, or the pencil to edit.'
                      : ' · Click the pencil on any photo to edit its title, album, or filter section.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {currentAlbum && selectedAlbumId !== '__all__' && (
                    <button
                      type="button"
                      onClick={() => openEditAlbumModal(currentAlbum)}
                      className="inline-flex items-center gap-1.5 border border-[var(--border-medium)] bg-[var(--bg-admin-card)] px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit Album</span>
                    </button>
                  )}
                  {currentAlbum && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedAlbumId(selectedAlbumId === '__all__' ? currentAlbum.id : '__all__')
                      }
                      className="border border-[var(--border-medium)] bg-[var(--bg-admin-card)] px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
                    >
                      {selectedAlbumId === '__all__'
                        ? `Show only "${currentAlbum.name}"`
                        : 'Show all photos'}
                    </button>
                  )}
                  {(() => {
                    const defaultSiteLoc = cms.site.location.split('·')[0].trim();
                    const isFallbackExif = (p: PhotoItem) =>
                      (p.exif.camera === 'Sony A7 IV' ||
                        p.exif.camera === 'Camera' ||
                        !p.exif.camera) &&
                      (p.exif.lens === '50mm f/1.4 GM' ||
                        p.exif.lens === 'Lens' ||
                        !p.exif.lens) &&
                      p.exif.focalLength === '50mm' &&
                      p.exif.aperture === 'f/2.0' &&
                      p.exif.shutter === '1/250s' &&
                      p.exif.iso === 'ISO 200';
                    const isDefaultLoc = (p: PhotoItem) =>
                      Boolean(
                        p.exif.location &&
                          (p.exif.location === defaultSiteLoc ||
                            p.exif.location === 'Galle & Colombo, Sri Lanka')
                      );
                    const isBoilerplateDesc = (p: PhotoItem) =>
                      p.description.startsWith('Uploaded via Admin CMS') ||
                      p.description.startsWith('Captured for ');

                    const targets: Array<{ div: 'southframe' | 'minindu'; photo: PhotoItem }> = [
                      ...cms.southframePhotos
                        .filter((p) => isFallbackExif(p) || isDefaultLoc(p) || isBoilerplateDesc(p))
                        .map((photo) => ({ div: 'southframe' as const, photo })),
                      ...cms.mininduPhotos
                        .filter((p) => isFallbackExif(p) || isDefaultLoc(p) || isBoilerplateDesc(p))
                        .map((photo) => ({ div: 'minindu' as const, photo })),
                    ];
                    if (targets.length === 0) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          targets.forEach(({ div, photo: p }) => {
                            const fallbackExif = isFallbackExif(p);
                            const defaultLoc = isDefaultLoc(p);
                            const boilerplateDesc = isBoilerplateDesc(p);
                            cms.updatePhoto(div, p.id, {
                              ...(boilerplateDesc ? { description: '' } : {}),
                              exif: {
                                ...p.exif,
                                ...(fallbackExif
                                  ? {
                                      camera: '',
                                      lens: '',
                                      focalLength: '',
                                      aperture: '',
                                      shutter: '',
                                      iso: '',
                                      year: '',
                                    }
                                  : {}),
                                ...(defaultLoc ? { location: '' } : {}),
                              },
                            });
                          });
                          showToast(
                            `Cleaned default/fake data on ${targets.length} photo${targets.length === 1 ? '' : 's'}.`
                          );
                        }}
                        className="border border-[#D12424] bg-[#D12424]/10 px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[#D12424] transition-colors hover:bg-[#D12424] hover:text-white"
                      >
                        Clean Fake Data ({targets.length})
                      </button>
                    );
                  })()}
                </div>
              </div>

              {visiblePhotos.length === 0 ? (
                <div className="border border-dashed border-[var(--border-medium)] bg-[var(--bg-admin-card)] px-6 py-14 text-center">
                  <ImagePlus className="mx-auto h-6 w-6 text-[var(--text-secondary)]" />
                  <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                    No photos in {currentAlbum ? `"${currentAlbum.name}"` : 'this album'} yet
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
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
                        className="group relative overflow-hidden border border-[var(--border-rule)] bg-[var(--bg-admin-card)]"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D0D0B]">
                          <img
                            src={photo.thumbSrc || photo.src}
                            alt={photo.alt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                          {isCover && (
                            <span className="absolute left-2 top-2 bg-[var(--accent-primary)] px-2 py-0.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-white">
                              Album Cover
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 p-2.5">
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                              {photo.title}
                            </div>
                            <div className="truncate font-archivo text-[10px] uppercase text-[var(--text-secondary)]">
                              {selectedAlbumId === '__all__' && targetAlb
                                ? `${targetAlb.name} · ${photo.category}`
                                : photo.category}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            {targetAlb && (
                              <button
                                type="button"
                                onClick={() => {
                                  cms.setAlbumCover(targetAlb.id, photo.id);
                                  showToast(`Set as cover for "${targetAlb.name}".`);
                                }}
                                title={`Set as cover for ${targetAlb.name}`}
                                aria-label={`Set ${photo.title} as album cover`}
                                className={`p-1.5 transition-colors ${
                                  isCover
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <Star className={`h-3.5 w-3.5 ${isCover ? 'fill-current' : ''}`} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditPhotoModal(photo)}
                              title="Edit photo details"
                              aria-label={`Edit photo ${photo.title}`}
                              className="p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: `Delete "${photo.title}"?`,
                                  message: 'This permanently removes the photo from your website.',
                                  confirmLabel: 'Delete Photo',
                                  onConfirm: () => {
                                    cms.deletePhoto(photoDivision, photo.id);
                                    showToast('Photo removed.');
                                  },
                                })
                              }
                              title="Delete photo"
                              aria-label={`Delete photo ${photo.title}`}
                              className="p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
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

        {/* ================================================================
            TAB 2: DESIGN WORKS
           ================================================================ */}
        {tab === 'design' && (() => {
          const customCategories = cms.site.designSettings?.customCategories ?? [];
          const allCategories = [
            ...DESIGN_CATEGORIES,
            ...customCategories.map((c) => ({
              id: c.id,
              label: c.title,
              short: c.title,
              hint: c.subtitle || 'Custom design section',
              aspect: c.aspect ?? 'landscape',
              isCustom: true,
            })),
          ];
          const categoryMeta = allCategories.map((c) => ({
            ...c,
            count: cms.designMoodboards.filter((i) => i.category === c.id).length,
          }));
          const activeTargetLabel =
            categoryMeta.find((c) => c.id === designCat)?.label ?? 'Design Works';
          const randomizeOrder = Boolean(cms.site.designSettings?.randomizeOrder);

          const subCategoriesForUploadCat = Array.from(
            new Set(
              cms.designMoodboards
                .filter((i) => i.category === designCat && i.subCategory)
                .map((i) => i.subCategory!.trim())
            )
          );

          const categoryFilteredItems =
            designFilter === 'all'
              ? cms.designMoodboards
              : cms.designMoodboards.filter((i) => i.category === designFilter);

          const subCategoriesForFilter = Array.from(
            new Set(
              categoryFilteredItems
                .map((i) => i.subCategory?.trim())
                .filter((s): s is string => Boolean(s))
            )
          );

          const visibleDesignItems =
            designSubFilter === 'all'
              ? categoryFilteredItems
              : categoryFilteredItems.filter(
                  (i) => (i.subCategory || '').trim().toLowerCase() === designSubFilter.toLowerCase()
                );

          const handleCreateDesignCategory = (e: FormEvent) => {
            e.preventDefault();
            const title = newDesignCatTitle.trim();
            if (!title) return;
            const slug = title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '');
            const id = allCategories.some((c) => c.id === slug)
              ? `${slug}-${Date.now().toString().slice(-4)}`
              : slug || `cat-${Date.now().toString().slice(-4)}`;
            const nextCustom = [
              ...customCategories,
              {
                id,
                index: `BOARD ${String(allCategories.length + 1).padStart(2, '0')}`,
                title,
                subtitle: newDesignCatDesc.trim() || `${title} visual works and explorations.`,
                palette: ['#141417', '#D12424', '#4c4a46', '#e4e4e2'],
                aspect: newDesignCatAspect,
                isCustom: true,
              },
            ];
            cms.updateSite({
              designSettings: {
                ...(cms.site.designSettings ?? {}),
                customCategories: nextCustom,
              },
            });
            setDesignCat(id);
            setDesignFilter(id);
            setDesignSubFilter('all');
            setNewDesignCatTitle('');
            setNewDesignCatDesc('');
            setShowCreateDesignCat(false);
            showToast(`Created category "${title}".`);
          };

          const handleDeleteCustomCategory = (catId: string, catLabel: string) => {
            const nextCustom = customCategories.filter((c) => c.id !== catId);
            cms.updateSite({
              designSettings: {
                ...(cms.site.designSettings ?? {}),
                customCategories: nextCustom,
              },
            });
            if (designCat === catId) setDesignCat('manipulations');
            if (designFilter === catId) setDesignFilter('all');
            showToast(`Removed category "${catLabel}".`);
          };

          return (
            <div className="mt-8 space-y-8">
              {/* Collapsible Upload Panel so Design Gallery is immediately visible */}
              <div className="border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                      Upload &amp; Organize
                    </span>
                    <h2 className="mt-0.5 text-lg font-medium sm:text-xl">Add Design Works</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextVal = !randomizeOrder;
                        cms.updateSite({
                          designSettings: {
                            ...(cms.site.designSettings ?? {}),
                            randomizeOrder: nextVal,
                          },
                        });
                        showToast(
                          nextVal
                            ? 'Design Works order set to Randomize on page load.'
                            : 'Design Works order set to Latest First.'
                        );
                      }}
                      title="Randomize the display order of uploaded images on the Design page"
                      className={`inline-flex items-center gap-1.5 border px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                        randomizeOrder
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                          : 'border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                      }`}
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Randomize Order: {randomizeOrder ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCreateDesignCat((v) => !v)}
                      className="inline-flex items-center gap-1.5 border border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>New Category</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowDesignUploader((v) => !v)}
                      className={`inline-flex items-center gap-1.5 border px-4 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                        showDesignUploader
                          ? 'border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)]'
                          : 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white'
                      }`}
                    >
                      {showDesignUploader ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      <span>{showDesignUploader ? 'Hide Uploader' : 'Upload Design Works'}</span>
                    </button>
                  </div>
                </div>

                {showCreateDesignCat && (
                  <form
                    onSubmit={handleCreateDesignCategory}
                    className="mt-5 border-t border-[var(--border-rule)] pt-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--accent-primary)]">
                        Create New Design Category
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCreateDesignCat(false)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <label className="block font-archivo text-[10px] font-medium uppercase text-[var(--text-secondary)]">
                          Category Name
                        </label>
                        <input
                          type="text"
                          required
                          value={newDesignCatTitle}
                          onChange={(e) => setNewDesignCatTitle(e.target.value)}
                          placeholder="e.g. Social Media, Packaging"
                          className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block font-archivo text-[10px] font-medium uppercase text-[var(--text-secondary)]">
                          Short Description (optional)
                        </label>
                        <input
                          type="text"
                          value={newDesignCatDesc}
                          onChange={(e) => setNewDesignCatDesc(e.target.value)}
                          placeholder="Shown under the section title on Design page"
                          className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block font-archivo text-[10px] font-medium uppercase text-[var(--text-secondary)]">
                          Card Shape
                        </label>
                        <select
                          value={newDesignCatAspect}
                          onChange={(e) =>
                            setNewDesignCatAspect(e.target.value as 'portrait' | 'landscape' | 'square')
                          }
                          className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                        >
                          <option value="landscape">Landscape (4:3)</option>
                          <option value="portrait">Portrait (4:5)</option>
                          <option value="square">Square (1:1)</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2 font-archivo text-[10px] font-medium uppercase text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Create Category
                      </button>
                    </div>
                  </form>
                )}

                {showDesignUploader && (
                  <div className="mt-5 border-t border-[var(--border-rule)] pt-5">
                    {/* Step 1: Visual Category Picker */}
                    <div>
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                        1. Choose Section on Design Page
                      </label>
                      <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {categoryMeta.map((cat) => {
                          const active = designCat === cat.id;
                          return (
                            <div
                              key={cat.id}
                              onClick={() => setDesignCat(cat.id)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setDesignCat(cat.id);
                                }
                              }}
                              className={`cursor-pointer border p-3 text-left transition-colors ${
                                active
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                                  : 'border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] hover:border-[var(--text-primary)]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium text-[var(--text-primary)]">
                                  {cat.label}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-archivo text-[10px] text-[var(--text-secondary)]">
                                    {cat.count}
                                  </span>
                                  {cat.isCustom && cat.count === 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteCustomCategory(cat.id, cat.label);
                                      }}
                                      title={`Delete empty category "${cat.label}"`}
                                      className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="mt-1 text-xs text-[var(--text-secondary)]">{cat.hint}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step 2: Sub-Category / Series inside selected category */}
                    <div className="mt-4">
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                        2. Sub-Category inside {activeTargetLabel} (optional)
                      </label>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Group works into separate sub-categories inside this section (just like Photography sections).
                      </p>
                      <div className="mt-2">
                        <DesignSubCategoryPicker
                          value={designSubCat}
                          onChange={setDesignSubCat}
                          existingSubCategories={subCategoriesForUploadCat}
                        />
                      </div>
                    </div>

                    {/* Step 3: Clickable Software Chips + Date */}
                    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <div className="lg:col-span-8">
                        <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                          3. Software Used
                        </label>
                        <div className="mt-2">
                          <ToolChipPicker value={designTools} onChange={setDesignTools} />
                        </div>
                      </div>
                      <div className="lg:col-span-4">
                        <label className="block font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-secondary)]">
                          4. Project Date
                        </label>
                        <input
                          type="date"
                          aria-label="Design work date"
                          value={designYear}
                          onChange={(e) => setDesignYear(e.target.value)}
                          className="mt-2 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Dropzone */}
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
                      className={`mt-5 flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-7 text-center transition-colors ${
                        isDraggingDesign
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                          : 'border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] hover:border-[var(--text-primary)]'
                      }`}
                    >
                      {uploading ? (
                        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-primary)]" />
                      ) : (
                        <ImagePlus className="h-6 w-6 text-[var(--accent-primary)]" />
                      )}
                      <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                        {uploading
                          ? 'Uploading & preparing your design works...'
                          : `Drop images here to add to ${activeTargetLabel}${designSubCat ? ` · ${designSubCat}` : ''}`}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Or click to choose multiple images · You can rename or recategorize any item below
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
                )}
              </div>

              {/* Filterable Gallery Bar */}
              <div className="space-y-4">
                <div className="space-y-3 border-b border-[var(--border-rule)] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDesignFilter('all');
                          setDesignSubFilter('all');
                        }}
                        className={`border px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                          designFilter === 'all'
                            ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                            : 'border-[var(--border-medium)] bg-[var(--bg-admin-card)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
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
                            setDesignSubFilter('all');
                          }}
                          className={`border px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                            designFilter === cat.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                              : 'border-[var(--border-medium)] bg-[var(--bg-admin-card)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                          }`}
                        >
                          {cat.short} ({cat.count})
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDesignSelectMode((prev) => {
                            const next = !prev;
                            if (!next) setSelectedDesignIds([]);
                            else setBulkDesignCat(designFilter === 'all' ? designCat : designFilter);
                            return next;
                          });
                        }}
                        className={`inline-flex items-center gap-1.5 border px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                          designSelectMode
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                            : 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{designSelectMode ? 'Done Organizing' : 'Select & Categorize'}</span>
                      </button>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {designSelectMode
                          ? 'Click images below to select multiple and move them to any category.'
                          : 'Click the pencil on any work to rename, move, or assign a sub-category.'}
                      </span>
                    </div>
                  </div>

                  {designSelectMode && (
                    <div className="mt-3 space-y-4 border border-[var(--accent-primary)] bg-[var(--bg-admin-card)] p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
                        <div className="flex items-center gap-2">
                          <span className="bg-[var(--accent-primary)] px-2 py-0.5 font-archivo text-[10px] font-medium uppercase text-white">
                            {selectedDesignIds.length} Selected
                          </span>
                          <span className="text-xs text-[var(--text-secondary)]">
                            Choose a category and optional sub-category below, then click Apply.
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDesignIds(visibleDesignItems.map((i) => i.id))}
                            className="border border-[var(--border-medium)] px-2.5 py-1 font-archivo text-[10px] font-medium uppercase text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                          >
                            Select All Shown ({visibleDesignItems.length})
                          </button>
                          {selectedDesignIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedDesignIds([])}
                              className="border border-[var(--border-rule)] px-2.5 py-1 font-archivo text-[10px] font-medium uppercase text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="lg:col-span-6">
                          <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                            Move to Category
                          </label>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {categoryMeta.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setBulkDesignCat(cat.id)}
                                className={`border px-3 py-1.5 font-archivo text-[10px] font-medium uppercase transition-colors ${
                                  bulkDesignCat === cat.id
                                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                                    : 'border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                                }`}
                              >
                                {cat.short}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="lg:col-span-6">
                          <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                            Sub-Category inside {categoryMeta.find((c) => c.id === bulkDesignCat)?.label ?? bulkDesignCat} (optional)
                          </label>
                          <div className="mt-1.5">
                            <DesignSubCategoryPicker
                              value={bulkDesignSubCat}
                              onChange={setBulkDesignSubCat}
                              existingSubCategories={Array.from(
                                new Set(
                                  cms.designMoodboards
                                    .filter((m) => m.category === bulkDesignCat && m.subCategory)
                                    .map((m) => m.subCategory!.trim())
                                )
                              )}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={selectedDesignIds.length === 0}
                          onClick={() => {
                            const customCatObj = customCategories.find((c) => c.id === bulkDesignCat);
                            const resolvedAspect: 'portrait' | 'landscape' | 'square' =
                              customCatObj?.aspect ??
                              (bulkDesignCat === 'flyers'
                                ? 'portrait'
                                : bulkDesignCat === 'logos'
                                  ? 'square'
                                  : 'landscape');
                            const targetLabel = categoryLabelFor(bulkDesignCat, customCategories);
                            cms.bulkUpdateMoodboardItems(selectedDesignIds, {
                              category: bulkDesignCat,
                              categoryLabel: targetLabel,
                              subCategory: bulkDesignSubCat.trim() || undefined,
                              aspect: resolvedAspect,
                            });
                            showToast(
                              `Moved ${selectedDesignIds.length} design work${selectedDesignIds.length > 1 ? 's' : ''} to ${targetLabel}${bulkDesignSubCat.trim() ? ` · ${bulkDesignSubCat.trim()}` : ''}.`
                            );
                            setSelectedDesignIds([]);
                          }}
                          className="inline-flex items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            Apply to {selectedDesignIds.length} Selected
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {subCategoriesForFilter.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="mr-1 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Sub-Categories:
                      </span>
                      <button
                        type="button"
                        onClick={() => setDesignSubFilter('all')}
                        className={`border px-2.5 py-1 font-archivo text-[9px] font-medium tracking-[0.06em] uppercase transition-colors ${
                          designSubFilter === 'all'
                            ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                            : 'border-[var(--border-rule)] bg-[var(--bg-admin-card)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        All
                      </button>
                      {subCategoriesForFilter.map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => setDesignSubFilter(sub)}
                          className={`border px-2.5 py-1 font-archivo text-[9px] font-medium tracking-[0.06em] uppercase transition-colors ${
                            designSubFilter === sub
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                              : 'border-[var(--border-rule)] bg-[var(--bg-admin-card)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {sub}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {visibleDesignItems.length === 0 ? (
                  <div className="border border-dashed border-[var(--border-medium)] bg-[var(--bg-admin-card)] px-6 py-14 text-center">
                    <ImagePlus className="mx-auto h-6 w-6 text-[var(--text-secondary)]" />
                    <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                      No design works in this section yet
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Drop images into the upload box above to add your first piece.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {visibleDesignItems.map((item) => {
                      const isSelected = selectedDesignIds.includes(item.id);
                      const toggleItemSelect = () => {
                        setSelectedDesignIds((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((id) => id !== item.id)
                            : [...prev, item.id]
                        );
                      };
                      return (
                      <div
                        key={item.id}
                        onClick={designSelectMode ? toggleItemSelect : undefined}
                        className={`group relative border bg-[var(--bg-admin-card)] transition-colors ${
                          designSelectMode ? 'cursor-pointer' : ''
                        } ${
                          isSelected
                            ? 'border-2 border-[var(--accent-primary)]'
                            : 'border-[var(--border-rule)]'
                        }`}
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-[#0D0D0B]">
                          <img
                            src={item.thumbSrc || item.src}
                            alt={item.alt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          {designSelectMode && (
                            <span
                              className={`absolute left-2 top-2 inline-flex h-6 w-6 items-center justify-center border text-white transition-colors ${
                                isSelected
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]'
                                  : 'border-white/60 bg-black/60'
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </span>
                          )}
                        </div>
                        <div className="space-y-2 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                                {item.title}
                              </div>
                              <div className="mt-0.5 truncate font-archivo text-[10px] uppercase text-[var(--text-secondary)]">
                                {item.categoryLabel}
                                {item.subCategory ? ` · ${item.subCategory}` : ''} · {item.year}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditDesignModal(item);
                                }}
                                title="Edit design work"
                                aria-label={`Edit ${item.title}`}
                                className="p-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  requestConfirm({
                                    title: `Delete "${item.title}"?`,
                                    message: `Remove this piece from your Design Works page?`,
                                    confirmLabel: 'Delete Item',
                                    onConfirm: () => {
                                      cms.deleteMoodboardItem(item.id);
                                      showToast('Design item removed.');
                                    },
                                  });
                                }}
                                aria-label={`Delete ${item.title}`}
                                className="p-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          {item.swatches && item.swatches.length > 0 && (
                            <div className="flex items-center gap-1 border-t border-[var(--border-rule)]/60 pt-2">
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
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* ================================================================
            TAB 3: WEBSITE & PROFILE (ORGANIZED INTO 4 CLEAN SUB-TABS)
           ================================================================ */}
        {tab === 'settings' && (
          <div className="mt-8 space-y-6">
            {/* Sub-tab bar */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'profile', label: 'Profile & Bio' },
                  { id: 'covers', label: 'Homepage Media' },
                  { id: 'socials', label: `Social Links (${siteDraft.socials.length})` },
                  { id: 'clients', label: `Clients (${(siteDraft.clients ?? []).length})` },
                  { id: 'kit', label: `My Kit & Tools (${(siteDraft.gear ?? []).length})` },
                ] as Array<{ id: SettingsSubTab; label: string }>
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSettingsSubTab(sub.id)}
                  className={`border px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase transition-colors ${
                    settingsSubTab === sub.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-rule)] bg-[var(--bg-admin-card)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {/* SUB-TAB 1: PROFILE & BIO */}
            {settingsSubTab === 'profile' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleSaveSite}
                  className="space-y-6 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-5 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-medium tracking-[-0.015em]">Profile &amp; Bio</h2>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Your name, contact details, and story shown across the home page.
                      </p>
                    </div>
                    {hasUnsavedProfile && (
                      <span className="border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-archivo text-[10px] font-medium uppercase text-amber-400">
                        Unsaved changes
                      </span>
                    )}
                  </div>

                  {/* Profile Photo Upload */}
                  <div className="flex flex-wrap items-center gap-5 border-b border-[var(--border-rule)] pb-6">
                    <div className="h-20 w-20 shrink-0 overflow-hidden border border-[var(--border-rule)] bg-[#0D0D0B]">
                      {siteDraft.authorImage ? (
                        <img
                          src={siteDraft.authorImage}
                          alt={siteDraft.name}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : null}
                    </div>
                    <div className="space-y-2">
                      <div className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Your Profile Photo
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white">
                          {authorUploading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          <span>{authorUploading ? 'Uploading...' : 'Change Photo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={authorUploading}
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setAuthorUploading(true);
                              try {
                                let nextUrl: string;
                                if (supabase) {
                                  const result = await optimizeImagePair(file);
                                  nextUrl = await uploadMediaBlob(
                                    `site/author-portrait-${Date.now()}.${extensionForMime(result.display.mimeType)}`,
                                    result.display.blob,
                                    result.display.blob.type || 'image/webp'
                                  );
                                } else {
                                  nextUrl = await compressImageFile(file, 960, 0.84);
                                }
                                setSiteDraft((prev) => ({ ...prev, authorImage: nextUrl }));
                                cms.updateSite({ authorImage: nextUrl });
                                showToast('Profile photo updated.');
                              } catch {
                                showToast('Could not upload profile photo.');
                              } finally {
                                setAuthorUploading(false);
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <span className="text-xs text-[var(--text-secondary)]">
                          Shown in the top intro badge and About section.
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Website Logo Text
                      </label>
                      <input
                        type="text"
                        value={siteDraft.brandWordmark}
                        onChange={(e) => setSiteDraft({ ...siteDraft, brandWordmark: e.target.value })}
                        className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Your Full Name
                      </label>
                      <input
                        type="text"
                        value={siteDraft.name}
                        onChange={(e) => setSiteDraft({ ...siteDraft, name: e.target.value })}
                        className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={siteDraft.email}
                        onChange={(e) => setSiteDraft({ ...siteDraft, email: e.target.value })}
                        className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        WhatsApp / Phone Number
                      </label>
                      <input
                        type="text"
                        value={siteDraft.phone}
                        onChange={(e) => setSiteDraft({ ...siteDraft, phone: e.target.value })}
                        className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Location
                      </label>
                      <input
                        type="text"
                        value={siteDraft.location}
                        onChange={(e) => setSiteDraft({ ...siteDraft, location: e.target.value })}
                        className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Short Tagline
                      </label>
                      <input
                        type="text"
                        value={siteDraft.tagline}
                        onChange={(e) => setSiteDraft({ ...siteDraft, tagline: e.target.value })}
                        className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        About Me Story
                      </label>
                      <textarea
                        rows={4}
                        value={siteDraft.extendedBio}
                        onChange={(e) => setSiteDraft({ ...siteDraft, extendedBio: e.target.value })}
                        className="mt-1.5 w-full resize-none border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-5 py-2.5 text-sm font-medium text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    <span>Save Profile &amp; Bio</span>
                    <Check className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}

            {/* SUB-TAB 2: SOCIAL LINKS */}
            {settingsSubTab === 'socials' && (
              <div className="grid grid-cols-1 gap-8 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-5 sm:p-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-medium tracking-[-0.015em]">Social Media Links</h2>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Drag rows up or down to change their order on your Contact section.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-[var(--border-rule)] border-y border-[var(--border-rule)]">
                    {siteDraft.socials.map((soc, idx) => {
                      const isDragged = dragSocialIdx === idx;
                      const isDropTarget = dragOverSocialIdx === idx && dragSocialIdx !== idx;
                      const isEditing = editingSocialIndex === idx;
                      return (
                        <div
                          key={`${soc.id}-${soc.handle || idx}`}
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
                          className={`flex cursor-grab items-center justify-between gap-2 py-3 transition-all duration-200 ease-out active:cursor-grabbing ${
                            isDragged
                              ? 'scale-[0.985] bg-[var(--accent-tint)] px-2 opacity-65 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-[var(--accent-primary)]/40'
                              : ''
                          } ${isEditing ? 'bg-[var(--accent-tint)] px-2' : ''} ${
                            isDropTarget ? 'border-t-2 border-t-[var(--accent-primary)] bg-[var(--accent-tint)] px-2' : ''
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <GripVertical className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-primary)]/60 text-[var(--text-primary)]">
                              <SocialIcon id={soc.id || soc.label} className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="font-archivo text-xs font-medium uppercase tracking-[0.06em]">
                                {soc.label}
                              </div>
                              <div className="truncate text-xs text-[var(--text-secondary)]">{soc.href}</div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleStartEditSocial(idx)}
                              aria-label={`Edit ${soc.label}`}
                              title={`Edit ${soc.label}`}
                              className="p-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: `Remove ${soc.label}?`,
                                  message: `Remove "${soc.handle}" from your Contact section?`,
                                  confirmLabel: 'Remove Link',
                                  onConfirm: () => handleDeleteSocial(idx),
                                })
                              }
                              aria-label={`Remove ${soc.label}`}
                              title={`Remove ${soc.label}`}
                              className="p-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3.5 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      {editingSocialIndex !== null ? 'Edit Social Link' : 'Add New Social Link'}
                    </span>
                    {editingSocialIndex !== null && (
                      <button
                        type="button"
                        onClick={handleCancelEditSocial}
                        className="font-archivo text-[10px] font-medium uppercase text-[var(--text-primary)] underline-offset-2 hover:underline"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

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
                              ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                              : 'border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                          }`}
                        >
                          <SocialIcon id={preset.id} className="h-3 w-3" />
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Platform Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Instagram · Southframes"
                      value={newSocial.label}
                      onChange={(e) => setNewSocial({ ...newSocial, label: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Profile Link (URL)
                    </label>
                    <input
                      type="text"
                      placeholder={
                        SOCIAL_PRESETS.find((p) => p.id === newSocial.id)?.placeholder ?? 'https://...'
                      }
                      value={newSocial.href}
                      onChange={(e) => setNewSocial({ ...newSocial, href: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Username / Handle (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. @southframes.by.minindu"
                      value={newSocial.handle}
                      onChange={(e) => setNewSocial({ ...newSocial, handle: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveSocial}
                    disabled={!newSocial.label.trim() || !newSocial.href.trim()}
                    className="inline-flex w-full items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-45"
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
            )}

            {/* SUB-TAB 3: CLIENTS */}
            {settingsSubTab === 'clients' && (
              <div className="space-y-6 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-5 sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-medium tracking-[-0.015em]">
                      Trusted Clients &amp; Brands
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Shown under your About section on the home page. Upload a logo or leave blank for a clean text name.
                    </p>
                  </div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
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
                              : 'border-[var(--border-rule)] bg-[var(--bg-primary)]/40'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {client.logo ? (
                              <div className="flex h-10 w-14 shrink-0 items-center justify-center border border-[var(--border-rule)]/70 bg-[var(--bg-admin-card)] p-1">
                                <img
                                  src={client.logo}
                                  alt={client.name}
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                            ) : (
                              <div className="flex h-10 w-14 shrink-0 items-center justify-center border border-dashed border-[var(--border-rule)] bg-[var(--bg-admin-card)]/60 font-archivo text-[9px] uppercase text-[var(--text-secondary)]">
                                Text
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                                {client.name}
                              </div>
                              {client.sector && (
                                <div className="truncate font-archivo text-[10px] uppercase text-[var(--text-secondary)]">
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
                              className="p-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: `Remove ${client.name}?`,
                                  message: `Remove "${client.name}" from your clients list?`,
                                  confirmLabel: 'Remove Client',
                                  onConfirm: () => handleDeleteClient(idx),
                                })
                              }
                              aria-label={`Remove ${client.name}`}
                              className="p-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-4 border-t border-[var(--border-rule)] pt-5">
                  {editingClientIndex !== null && (
                    <div className="flex items-center justify-between gap-2 bg-[var(--accent-tint)] px-3 py-2 text-xs">
                      <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                        Editing: {(siteDraft.clients ?? [])[editingClientIndex]?.name}
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelEditClient}
                        className="font-archivo text-[10px] font-medium uppercase text-[var(--text-primary)] hover:underline"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-4">
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Client / Brand Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Cinnamon Grand"
                        value={newClient.name}
                        onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                        className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Industry (optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Hospitality"
                        value={newClient.sector}
                        onChange={(e) => setNewClient({ ...newClient, sector: e.target.value })}
                        className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                        Brand Logo (optional)
                      </label>
                      {newClient.logo ? (
                        <div className="mt-1 flex h-[38px] items-center justify-between gap-2 border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <img
                              src={newClient.logo}
                              alt="Client logo preview"
                              className="h-6 w-8 shrink-0 object-contain"
                            />
                            <button
                              type="button"
                              onClick={() => clientLogoInputRef.current?.click()}
                              className="truncate font-archivo text-[10px] font-medium uppercase text-[var(--text-primary)] hover:underline"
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
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="mt-1 inline-flex h-[38px] w-full cursor-pointer items-center justify-center gap-2 border border-dashed border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] px-3 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]">
                          {clientLogoUploading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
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
                        className="inline-flex h-[38px] w-full items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 text-xs font-medium text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-50"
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
            )}

            {/* SUB-TAB 4: MY KIT & TOOLS */}
            {settingsSubTab === 'kit' && (
              <div className="space-y-6 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-5 sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-medium tracking-[-0.015em]">My Kit &amp; Tools</h2>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Shown next to the interactive 3D camera on your home page.
                    </p>
                  </div>
                  {(siteDraft.gear ?? []).length < 4 && (
                    <button
                      type="button"
                      onClick={handleRestoreDefaultGear}
                      className="inline-flex items-center gap-1.5 border border-[var(--border-medium)] px-3 py-1.5 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restore Default 4 Cards</span>
                    </button>
                  )}
                </div>

                {(siteDraft.gear ?? []).length > 0 && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(siteDraft.gear ?? []).map((gear, idx) => (
                      <div
                        key={`${gear.id}-${idx}`}
                        className={`flex flex-col justify-between gap-3 border p-4 transition-colors ${
                          editingGearIndex === idx
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-tint)]'
                            : 'border-[var(--border-rule)] bg-[var(--bg-primary)]/40'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)]">
                              {gear.code}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleStartEditGear(idx)}
                                aria-label={`Edit ${gear.title}`}
                                className="p-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  requestConfirm({
                                    title: `Remove "${gear.title}"?`,
                                    message: `Remove "${gear.title}" from your Kit & Tools section?`,
                                    confirmLabel: 'Remove Card',
                                    onConfirm: () => handleDeleteGear(idx),
                                  })
                                }
                                aria-label={`Remove ${gear.title}`}
                                className="p-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">{gear.title}</div>
                          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{gear.subtitle}</div>
                          {gear.items.length > 0 && (
                            <div className="mt-2 border-t border-[var(--border-rule)]/70 pt-2 text-[11px] text-[var(--text-primary)]/80">
                              {gear.items.join(' · ')}
                            </div>
                          )}
                        </div>
                        <div className="font-archivo text-[9px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                          {gear.linkLabel}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-rule)] pt-5 sm:grid-cols-12 sm:items-end">
                  <div className="flex items-center justify-between gap-2 sm:col-span-12">
                    <span className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      {editingGearIndex !== null ? 'Editing Kit Card' : 'Add Kit Card'}
                    </span>
                    {editingGearIndex !== null && (
                      <button
                        type="button"
                        onClick={handleCancelEditGear}
                        className="font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--accent-primary)] hover:underline"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Card Tag
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. OPTICS"
                      value={newGear.code}
                      onChange={(e) => setNewGear({ ...newGear, code: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Card Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Camera & Lenses"
                      value={newGear.title}
                      onChange={(e) => setNewGear({ ...newGear, title: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Short Description
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Full-frame shoot kit"
                      value={newGear.subtitle}
                      onChange={(e) => setNewGear({ ...newGear, subtitle: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Items List (separated by commas)
                    </label>
                    <input
                      type="text"
                      placeholder="Sony A7 IV, 50mm f/1.4 GM"
                      value={newGear.itemsText}
                      onChange={(e) => setNewGear({ ...newGear, itemsText: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      Button Destination
                    </label>
                    <select
                      value={newGear.linkTo}
                      onChange={(e) => setNewGear({ ...newGear, linkTo: e.target.value })}
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    >
                      {GEAR_LINK_OPTIONS.map((opt) => (
                        <option key={opt.to} value={opt.to}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                      3D Camera Part to Highlight
                    </label>
                    <select
                      value={newGear.cameraPart}
                      onChange={(e) =>
                        setNewGear({ ...newGear, cameraPart: e.target.value as GearCameraPartId })
                      }
                      className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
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
                      onClick={handleSaveGear}
                      disabled={!newGear.title.trim()}
                      className="inline-flex h-[38px] w-full items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 text-xs font-medium text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-45"
                    >
                      {editingGearIndex !== null ? (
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
            )}

            {/* SUB-TAB 2: HOMEPAGE DIVISION COVERS (3 SHOWCASE CARDS) */}
            {settingsSubTab === 'covers' && (
              <div className="space-y-6 border-[1.5px] border-[var(--border-rule)] bg-[var(--bg-admin-card)] p-5 sm:p-8">
                <div>
                  <h2 className="text-xl font-medium tracking-[-0.015em]">
                    Homepage Showcase Covers
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Choose which cover photo appears on the 3 main cards on your homepage (Design Archive, Southframes Studio, and Personal Photography). Leave as Auto to use the newest item automatically.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {(
                    [
                      {
                        key: 'design',
                        index: '01',
                        title: 'Design Archive',
                        fallbackSrc:
                          cms.designMoodboards[0]?.thumbSrc ||
                          cms.designMoodboards[0]?.src ||
                          cms.designProjects[0]?.coverImage ||
                          '',
                      },
                      {
                        key: 'southframe',
                        index: '02',
                        title: `${cms.site.studioName || 'Southframes'} Studio`,
                        fallbackSrc:
                          cms.southframePhotos[0]?.thumbSrc || cms.southframePhotos[0]?.src || '',
                      },
                      {
                        key: 'minindu',
                        index: '03',
                        title: cms.site.personalPhotoName || 'Minindu Photography',
                        fallbackSrc:
                          cms.mininduPhotos[0]?.thumbSrc || cms.mininduPhotos[0]?.src || '',
                      },
                    ] as Array<{
                      key: DivisionCoverKey;
                      index: string;
                      title: string;
                      fallbackSrc: string;
                    }>
                  ).map((card) => {
                    const customUrl = cms.site.divisionCovers?.[card.key];
                    const activePreview = customUrl || card.fallbackSrc;
                    const isUploadingThis = uploadingDivisionCover === card.key;
                    return (
                      <div
                        key={card.key}
                        className="flex flex-col border border-[var(--border-rule)] bg-[var(--bg-primary)]/40"
                      >
                        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0D0D0B]">
                          {activePreview ? (
                            <img
                              src={activePreview}
                              alt={card.title}
                              className="h-full w-full object-cover object-top"
                            />
                          ) : null}
                          <span className="absolute left-3 top-3 border border-white/25 bg-black/75 px-2 py-0.5 font-mono text-[10px] text-white">
                            {card.index}
                          </span>
                          <span
                            className={`absolute right-3 top-3 px-2 py-0.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-white ${
                              customUrl ? 'bg-[#D12424]' : 'bg-black/75'
                            }`}
                          >
                            {customUrl ? 'Custom Cover' : 'Auto'}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                          <div className="text-sm font-medium text-[var(--text-primary)]">
                            {card.title}
                          </div>

                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => setCoverPickerDivision(card.key)}
                              className="inline-flex w-full items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                            >
                              <ImagePlus className="h-3.5 w-3.5" />
                              Choose from Archive
                            </button>

                            <div className="flex gap-2">
                              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-2.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]">
                                <Upload className="h-3.5 w-3.5" />
                                <span>{isUploadingThis ? 'Uploading...' : 'Upload'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={isUploadingThis}
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!file) return;
                                    setUploadingDivisionCover(card.key);
                                    try {
                                      const { display } = await optimizeImagePair(file);
                                      const url = isSupabaseConfigured
                                        ? await uploadMediaBlob(
                                            `covers/${card.key}-${Date.now()}.${extensionForMime(display.mimeType)}`,
                                            display.blob,
                                            display.mimeType
                                          )
                                        : await blobToDataUrl(display.blob);
                                      const nextCovers = {
                                        ...(cms.site.divisionCovers ?? {}),
                                        [card.key]: url,
                                      };
                                      cms.updateSite({ divisionCovers: nextCovers });
                                      showToast(`${card.title} cover updated.`);
                                    } catch (err) {
                                      showToast(
                                        err instanceof Error
                                          ? err.message
                                          : 'Could not upload cover image.'
                                      );
                                    } finally {
                                      setUploadingDivisionCover(null);
                                    }
                                  }}
                                />
                              </label>

                              {customUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextCovers = { ...(cms.site.divisionCovers ?? {}) };
                                    delete nextCovers[card.key];
                                    cms.updateSite({ divisionCovers: nextCovers });
                                    showToast(`${card.title} reset to auto cover.`);
                                  }}
                                  className="border border-[var(--border-rule)] px-2.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Live Contact Sheet Frames (Marquee Rows 1 & 2) */}
                <div className="border-t border-[var(--border-rule)] pt-6">
                  <div>
                    <h3 className="text-lg font-medium tracking-[-0.015em]">
                      Live Contact Sheet Frames
                    </h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Pick the exact photos and design visuals that scroll in the Live Contact Sheet strip below the 3 showcase cards. Leave as Auto to show your newest uploads automatically.
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {(() => {
                      const selectedPhotoIds = cms.site.contactSheetIds?.photoIds ?? [];
                      const photoLookup = new Map<string, { id: string; title: string; src: string }>();
                      cms.southframePhotos.forEach((p) =>
                        photoLookup.set(`sf-${p.id}`, {
                          id: `sf-${p.id}`,
                          title: p.title,
                          src: p.thumbSrc || p.src,
                        })
                      );
                      cms.mininduPhotos.forEach((p) =>
                        photoLookup.set(`mv-${p.id}`, {
                          id: `mv-${p.id}`,
                          title: p.title,
                          src: p.thumbSrc || p.src,
                        })
                      );
                      const activePhotoPreviews =
                        selectedPhotoIds.length > 0
                          ? selectedPhotoIds
                              .map((id) => photoLookup.get(id))
                              .filter((x): x is { id: string; title: string; src: string } => Boolean(x))
                          : [
                              ...cms.southframePhotos.slice(0, 3).map((p) => ({
                                id: `sf-${p.id}`,
                                title: p.title,
                                src: p.thumbSrc || p.src,
                              })),
                              ...cms.mininduPhotos.slice(0, 3).map((p) => ({
                                id: `mv-${p.id}`,
                                title: p.title,
                                src: p.thumbSrc || p.src,
                              })),
                            ];

                      const selectedDesignIds = cms.site.contactSheetIds?.designIds ?? [];
                      const designById = new Map(cms.designMoodboards.map((d) => [d.id, d]));
                      const activeDesignPreviews =
                        selectedDesignIds.length > 0
                          ? selectedDesignIds
                              .map((id) => designById.get(id))
                              .filter((x): x is (typeof cms.designMoodboards)[number] => Boolean(x))
                              .map((d) => ({
                                id: d.id,
                                title: d.title,
                                src: d.thumbSrc || d.src,
                              }))
                          : cms.designMoodboards.slice(0, 6).map((d) => ({
                              id: d.id,
                              title: d.title,
                              src: d.thumbSrc || d.src,
                            }));

                      return (
                        <>
                          {/* Row 1: Photography Frames */}
                          <div className="flex flex-col justify-between gap-4 border border-[var(--border-rule)] bg-[var(--bg-primary)]/40 p-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium text-[var(--text-primary)]">
                                  Row 1 · Photography Frames
                                </span>
                                <span
                                  className={`px-2 py-0.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-white ${
                                    selectedPhotoIds.length > 0 ? 'bg-[#D12424]' : 'bg-black/75'
                                  }`}
                                >
                                  {selectedPhotoIds.length > 0
                                    ? `${selectedPhotoIds.length} Selected`
                                    : 'Auto'}
                                </span>
                              </div>
                              <div className="mt-3 grid grid-cols-6 gap-1.5">
                                {activePhotoPreviews.slice(0, 6).map((item) => (
                                  <div
                                    key={item.id}
                                    className="aspect-square overflow-hidden border border-[var(--border-rule)] bg-[#0D0D0B]"
                                  >
                                    <img
                                      src={item.src}
                                      alt={item.title}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setContactSheetPicker('photos')}
                                className="inline-flex flex-1 items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                              >
                                <ImagePlus className="h-3.5 w-3.5" />
                                Select Photos
                              </button>
                              {selectedPhotoIds.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    cms.updateSite({
                                      contactSheetIds: {
                                        ...(cms.site.contactSheetIds ?? {}),
                                        photoIds: [],
                                      },
                                    });
                                    showToast('Photography contact sheet reset to Auto.');
                                  }}
                                  className="border border-[var(--border-rule)] px-3 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                                >
                                  Use Auto
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Row 2: Design Visuals */}
                          <div className="flex flex-col justify-between gap-4 border border-[var(--border-rule)] bg-[var(--bg-primary)]/40 p-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium text-[var(--text-primary)]">
                                  Row 2 · Design Visuals
                                </span>
                                <span
                                  className={`px-2 py-0.5 font-archivo text-[9px] font-medium tracking-[0.08em] uppercase text-white ${
                                    selectedDesignIds.length > 0 ? 'bg-[#D12424]' : 'bg-black/75'
                                  }`}
                                >
                                  {selectedDesignIds.length > 0
                                    ? `${selectedDesignIds.length} Selected`
                                    : 'Auto'}
                                </span>
                              </div>
                              <div className="mt-3 grid grid-cols-6 gap-1.5">
                                {activeDesignPreviews.slice(0, 6).map((item) => (
                                  <div
                                    key={item.id}
                                    className="aspect-square overflow-hidden border border-[var(--border-rule)] bg-[#0D0D0B]"
                                  >
                                    <img
                                      src={item.src}
                                      alt={item.title}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setContactSheetPicker('designs')}
                                className="inline-flex flex-1 items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                              >
                                <ImagePlus className="h-3.5 w-3.5" />
                                Select Designs
                              </button>
                              {selectedDesignIds.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    cms.updateSite({
                                      contactSheetIds: {
                                        ...(cms.site.contactSheetIds ?? {}),
                                        designIds: [],
                                      },
                                    });
                                    showToast('Design contact sheet reset to Auto.');
                                  }}
                                  className="border border-[var(--border-rule)] px-3 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                                >
                                  Use Auto
                                </button>
                              )}
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Safe Existing Media AVIF Optimizer */}
                <div className="border-t border-[var(--border-rule)] pt-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-lg font-medium tracking-[-0.015em]">
                        Optimize Existing Uploads to AVIF
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Re-encodes existing WebP/JPEG/PNG uploads in your database and switches any item to AVIF only if the AVIF file is smaller. Nothing is deleted.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={avifMigrating}
                      onClick={async () => {
                        const photoJobs = [
                          ...cms.southframePhotos.map((p) => ({ kind: 'photo' as const, division: 'southframe' as const, item: p })),
                          ...cms.mininduPhotos.map((p) => ({ kind: 'photo' as const, division: 'minindu' as const, item: p })),
                        ].filter((j) => isConvertibleImageUrl(j.item.src) || isConvertibleImageUrl(j.item.thumbSrc));
                        const designJobs = cms.designMoodboards
                          .map((d) => ({ kind: 'design' as const, item: d }))
                          .filter((j) => isConvertibleImageUrl(j.item.src) || isConvertibleImageUrl(j.item.thumbSrc));
                        const allJobs = [...photoJobs, ...designJobs];

                        if (allJobs.length === 0) {
                          setAvifMigrationStatus('All uploaded database images are already optimized AVIF.');
                          showToast('All uploaded images are already AVIF.');
                          return;
                        }

                        setAvifMigrating(true);
                        let converted = 0;
                        let skipped = 0;
                        let savedTotal = 0;

                        try {
                          for (let i = 0; i < allJobs.length; i++) {
                            const job = allJobs[i];
                            setAvifMigrationStatus(
                              `Checking ${i + 1} / ${allJobs.length} (${converted} converted, ${formatBytes(savedTotal)} saved)...`
                            );
                            try {
                              const res = await tryConvertExistingToSmallerAvif(job.item.src, job.item.thumbSrc);
                              if (!res) {
                                skipped++;
                                continue;
                              }
                              const patch: { src?: string; thumbSrc?: string } = {};
                              if (job.kind === 'photo') {
                                const { thumbPath, displayPath } = buildStoragePaths(
                                  job.division,
                                  job.item.albumId,
                                  job.item.id,
                                  'avif',
                                  'avif'
                                );
                                if (res.display) {
                                  patch.src = supabase
                                    ? await uploadMediaBlob(displayPath, res.display.blob, 'image/avif')
                                    : await blobToDataUrl(res.display.blob);
                                }
                                if (res.thumb) {
                                  patch.thumbSrc = supabase
                                    ? await uploadMediaBlob(thumbPath, res.thumb.blob, 'image/avif')
                                    : await blobToDataUrl(res.thumb.blob);
                                }
                                if (patch.src || patch.thumbSrc) {
                                  cms.updatePhoto(job.division, job.item.id, patch);
                                  converted++;
                                  savedTotal += res.savedBytes;
                                }
                              } else {
                                const { thumbPath, displayPath } = buildStoragePaths(
                                  'design',
                                  job.item.category,
                                  job.item.id,
                                  'avif',
                                  'avif'
                                );
                                if (res.display) {
                                  patch.src = supabase
                                    ? await uploadMediaBlob(displayPath, res.display.blob, 'image/avif')
                                    : await blobToDataUrl(res.display.blob);
                                }
                                if (res.thumb) {
                                  patch.thumbSrc = supabase
                                    ? await uploadMediaBlob(thumbPath, res.thumb.blob, 'image/avif')
                                    : await blobToDataUrl(res.thumb.blob);
                                }
                                if (patch.src || patch.thumbSrc) {
                                  cms.updateMoodboardItem(job.item.id, patch);
                                  converted++;
                                  savedTotal += res.savedBytes;
                                }
                              }
                            } catch {
                              skipped++;
                            }
                          }
                          const summary = `Done: ${converted} converted to AVIF, ${skipped} kept as-is, ${formatBytes(savedTotal)} saved.`;
                          setAvifMigrationStatus(summary);
                          showToast(summary);
                        } finally {
                          setAvifMigrating(false);
                        }
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-50"
                    >
                      {avifMigrating ? 'Converting...' : 'Convert Existing to AVIF'}
                    </button>
                  </div>
                  {avifMigrationStatus && (
                    <p className="mt-3 font-mono text-[11px] text-[var(--text-secondary)]">
                      {avifMigrationStatus}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
          </>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed right-5 bottom-6 z-50 flex items-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-3 font-archivo text-xs font-medium tracking-[0.04em] text-[var(--bg-primary)] shadow-xl">
            <Check className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>{toast}</span>
          </div>
        )}
      </div>

      {/* ================================================================
          MODAL 1: EDIT ALBUM (+ ONE-CLICK BULK FILTER SECTION UPDATE)
         ================================================================ */}
      {editingAlbum && (() => {
        const albumPhotoCount = activePhotos.filter((p) => p.albumId === editingAlbum.id).length;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Edit album ${editingAlbum.name}`}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setEditingAlbum(null)}
          >
            <div
              data-lenis-prevent
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain border-[1.5px] border-[var(--text-primary)] bg-[var(--bg-admin-card)] p-6 text-[var(--text-primary)] shadow-2xl sm:p-7"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Edit Album Details
                  </span>
                  <h2 className="mt-1 text-xl font-medium">{editingAlbum.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAlbum(null)}
                  aria-label="Close"
                  className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEditAlbum} className="mt-5 space-y-4">
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                    Album Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editAlbumName}
                    onChange={(e) => setEditAlbumName(e.target.value)}
                    className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                    Short Description
                  </label>
                  <textarea
                    rows={2}
                    value={editAlbumDesc}
                    onChange={(e) => setEditAlbumDesc(e.target.value)}
                    placeholder="What was this shoot about?"
                    className="mt-1.5 w-full resize-none border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                    Year
                  </label>
                  <input
                    type="text"
                    value={editAlbumYear}
                    onChange={(e) => setEditAlbumYear(e.target.value)}
                    placeholder="2026"
                    className="mt-1.5 w-32 border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingAlbum(null)}
                    className="border border-[var(--border-medium)] px-4 py-2 font-archivo text-[11px] font-medium uppercase text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2 font-archivo text-[11px] font-medium uppercase text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save Album</span>
                  </button>
                </div>
              </form>

              {/* One-Click Bulk Gallery Filter Section Update */}
              {albumPhotoCount > 0 && (
                <div className="mt-6 space-y-3 border-t border-[var(--border-rule)] pt-5">
                  <div>
                    <div className="font-archivo text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--text-primary)]">
                      Bulk Update Filter Section
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Move all {albumPhotoCount} photo{albumPhotoCount === 1 ? '' : 's'} in this album to one website filter tab at once.
                    </p>
                  </div>
                  <FilterSectionPicker
                    value={editAlbumBulkSection}
                    options={divisionSectionOptions}
                    onChange={setEditAlbumBulkSection}
                    compact
                  />
                  <button
                    type="button"
                    onClick={handleApplyBulkSectionToAlbum}
                    disabled={!editAlbumBulkSection.trim()}
                    className="inline-flex w-full items-center justify-center gap-2 border border-[var(--accent-primary)] bg-[var(--accent-tint)] px-4 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-45"
                  >
                    <span>
                      Apply &ldquo;{editAlbumBulkSection}&rdquo; to all {albumPhotoCount} photo{albumPhotoCount === 1 ? '' : 's'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ================================================================
          MODAL 2: EDIT PHOTO DETAILS
         ================================================================ */}
      {editingPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit photo ${editingPhoto.title}`}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setEditingPhoto(null)}
        >
          <div
            data-lenis-prevent
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain border-[1.5px] border-[var(--text-primary)] bg-[var(--bg-admin-card)] p-6 text-[var(--text-primary)] shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={editingPhoto.thumbSrc || editingPhoto.src}
                  alt={editingPhoto.title}
                  className="h-12 w-16 shrink-0 border border-[var(--border-rule)] object-cover"
                />
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Edit Photo
                  </span>
                  <h2 className="mt-0.5 text-lg font-medium leading-tight">{editingPhoto.title}</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                aria-label="Close"
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPhoto} className="mt-5 space-y-4">
              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                  Photo Title
                </label>
                <input
                  type="text"
                  required
                  value={editPhotoTitle}
                  onChange={(e) => setEditPhotoTitle(e.target.value)}
                  className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                  Gallery Filter Section
                </label>
                <div className="mt-1.5">
                  <FilterSectionPicker
                    value={editPhotoCategory}
                    options={divisionSectionOptions}
                    onChange={setEditPhotoCategory}
                    compact
                  />
                </div>
              </div>

              {divisionAlbums.length > 0 && (
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                    Album
                  </label>
                  <select
                    value={editPhotoAlbumId}
                    onChange={(e) => setEditPhotoAlbumId(e.target.value)}
                    className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  >
                    <option value="">No album (unassigned)</option>
                    {divisionAlbums.map((alb) => (
                      <option key={alb.id} value={alb.id}>
                        {alb.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Optional Camera/Lens Disclosure */}
              <div className="border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowEditPhotoCamera((v) => !v)}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <span>Optional: Edit camera &amp; lens info</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      showEditPhotoCamera ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {showEditPhotoCamera && (
                  <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-rule)] p-3 sm:grid-cols-2">
                    <div>
                      <label className="block font-archivo text-[9px] uppercase text-[var(--text-secondary)]">
                        Camera
                      </label>
                      <input
                        type="text"
                        value={editPhotoCamera}
                        onChange={(e) => setEditPhotoCamera(e.target.value)}
                        className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-archivo text-[9px] uppercase text-[var(--text-secondary)]">
                        Lens
                      </label>
                      <input
                        type="text"
                        value={editPhotoLens}
                        onChange={(e) => setEditPhotoLens(e.target.value)}
                        className="mt-1 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPhoto(null)}
                  className="border border-[var(--border-medium)] px-4 py-2 font-archivo text-[11px] font-medium uppercase text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2 font-archivo text-[11px] font-medium uppercase text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Save Photo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL 3: EDIT DESIGN WORK
         ================================================================ */}
      {editingDesign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit design work ${editingDesign.title}`}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setEditingDesign(null)}
        >
          <div
            data-lenis-prevent
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain border-[1.5px] border-[var(--text-primary)] bg-[var(--bg-admin-card)] p-6 text-[var(--text-primary)] shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={editingDesign.thumbSrc || editingDesign.src}
                  alt={editingDesign.title}
                  className="h-12 w-16 shrink-0 border border-[var(--border-rule)] object-cover"
                />
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Edit Design Work
                  </span>
                  <h2 className="mt-0.5 text-lg font-medium leading-tight">{editingDesign.title}</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingDesign(null)}
                aria-label="Close"
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditDesign} className="mt-5 space-y-4">
              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                  Project Title
                </label>
                <input
                  type="text"
                  required
                  value={editDesignTitle}
                  onChange={(e) => setEditDesignTitle(e.target.value)}
                  className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                  Design Section
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[
                    ...DESIGN_CATEGORIES,
                    ...(cms.site.designSettings?.customCategories ?? []).map((c) => ({
                      id: c.id,
                      short: c.title,
                    })),
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setEditDesignCat(cat.id)}
                      className={`border px-2.5 py-2 font-archivo text-[10px] font-medium uppercase transition-colors ${
                        editDesignCat === cat.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                          : 'border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]'
                      }`}
                    >
                      {cat.short}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                  Sub-Category (optional)
                </label>
                <div className="mt-1.5">
                  <DesignSubCategoryPicker
                    value={editDesignSubCat}
                    onChange={setEditDesignSubCat}
                    existingSubCategories={Array.from(
                      new Set(
                        cms.designMoodboards
                          .filter((m) => m.category === editDesignCat && m.subCategory)
                          .map((m) => m.subCategory!.trim())
                      )
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                  Software Used
                </label>
                <div className="mt-1.5">
                  <ToolChipPicker value={editDesignTools} onChange={setEditDesignTools} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                    Year
                  </label>
                  <input
                    type="text"
                    value={editDesignYear}
                    onChange={(e) => setEditDesignYear(e.target.value)}
                    className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]">
                    Short Note (optional)
                  </label>
                  <input
                    type="text"
                    value={editDesignNotes}
                    onChange={(e) => setEditDesignNotes(e.target.value)}
                    placeholder="Brief description shown in preview"
                    className="mt-1.5 w-full border border-[var(--border-rule)] bg-[var(--bg-admin-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDesign(null)}
                  className="border border-[var(--border-medium)] px-4 py-2 font-archivo text-[11px] font-medium uppercase text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 py-2 font-archivo text-[11px] font-medium uppercase text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Save Design Work</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          SAFEGUARD CONFIRMATION MODAL
         ================================================================ */}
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
              className="w-full max-w-md border-[1.5px] border-[var(--text-primary)] bg-[var(--bg-admin-card)] p-6 text-[var(--text-primary)] shadow-2xl sm:p-8"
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
                    className="mt-1 text-xl font-medium tracking-[-0.02em] text-[var(--text-primary)]"
                  >
                    {pendingConfirm.title}
                  </h2>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                {pendingConfirm.message}
              </p>

              {requiresText && (
                <div className="mt-5">
                  <label
                    htmlFor="confirm-reset-input"
                    className="block font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)]"
                  >
                    Type <strong className="text-[var(--text-primary)]">{pendingConfirm.requireText}</strong> to confirm
                  </label>
                  <input
                    id="confirm-reset-input"
                    type="text"
                    autoFocus
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder={pendingConfirm.requireText}
                    className="mt-1.5 w-full border border-[var(--border-medium)] bg-[var(--bg-admin-subtle)] px-3 py-2 font-archivo text-sm uppercase tracking-[0.08em] text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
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
                  className="border border-[var(--border-medium)] bg-transparent px-4 py-2.5 font-archivo text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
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

      {/* ================================================================
          MODAL: PICK HOMEPAGE COVER FROM ARCHIVE
         ================================================================ */}
      {coverPickerDivision && (() => {
        const pickerTitle =
          coverPickerDivision === 'design'
            ? 'Design Archive Cover'
            : coverPickerDivision === 'southframe'
              ? `${cms.site.studioName || 'Southframes'} Studio Cover`
              : `${cms.site.personalPhotoName || 'Minindu Photography'} Cover`;
        const candidates: Array<{ id: string; label: string; src: string }> =
          coverPickerDivision === 'design'
            ? [
                ...cms.designMoodboards.map((d) => ({
                  id: d.id,
                  label: d.title,
                  src: d.thumbSrc || d.src,
                })),
                ...cms.designProjects.map((p) => ({
                  id: p.slug,
                  label: p.title,
                  src: p.coverImage,
                })),
              ]
            : (coverPickerDivision === 'southframe'
                ? cms.southframePhotos
                : cms.mininduPhotos
              ).map((p) => ({
                id: p.id,
                label: p.title,
                src: p.thumbSrc || p.src,
              }));
        const currentSelected = cms.site.divisionCovers?.[coverPickerDivision];

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Choose ${pickerTitle}`}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setCoverPickerDivision(null)}
          >
            <div
              data-lenis-prevent
              className="max-h-[88vh] w-full max-w-3xl overflow-y-auto border-[1.5px] border-[var(--text-primary)] bg-[var(--bg-admin-card)] p-5 text-[var(--text-primary)] shadow-2xl sm:p-7"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Homepage Showcase
                  </span>
                  <h2 className="mt-1 text-xl font-medium">Choose {pickerTitle}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCoverPickerDivision(null)}
                  className="border border-[var(--border-rule)] p-2 hover:border-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {candidates.map((item) => {
                  const isSelected = currentSelected === item.src;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        cms.updateSite({
                          divisionCovers: {
                            ...(cms.site.divisionCovers ?? {}),
                            [coverPickerDivision]: item.src,
                          },
                        });
                        setCoverPickerDivision(null);
                        showToast(`${pickerTitle} updated.`);
                      }}
                      className={`group relative aspect-[4/5] overflow-hidden border-2 bg-[#0D0D0B] text-left transition-all ${
                        isSelected
                          ? 'border-[#D12424]'
                          : 'border-[var(--border-rule)] hover:border-[var(--text-primary)]'
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.label}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                      {isSelected && (
                        <span className="absolute right-2 top-2 bg-[#D12424] px-2 py-0.5 font-archivo text-[9px] font-medium uppercase text-white">
                          Selected
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================
          MODAL: PICK LIVE CONTACT SHEET FRAMES (MULTI-SELECT)
         ================================================================ */}
      {contactSheetPicker && (() => {
        const isPhotos = contactSheetPicker === 'photos';
        const selectedIds = isPhotos
          ? (cms.site.contactSheetIds?.photoIds ?? [])
          : (cms.site.contactSheetIds?.designIds ?? []);

        const candidates: Array<{ id: string; label: string; badge: string; src: string }> =
          isPhotos
            ? [
                ...cms.southframePhotos.map((p) => ({
                  id: `sf-${p.id}`,
                  label: p.title,
                  badge: 'Southframes',
                  src: p.thumbSrc || p.src,
                })),
                ...cms.mininduPhotos.map((p) => ({
                  id: `mv-${p.id}`,
                  label: p.title,
                  badge: 'Personal',
                  src: p.thumbSrc || p.src,
                })),
              ]
            : cms.designMoodboards.map((d) => ({
                id: d.id,
                label: d.title,
                badge: d.categoryLabel,
                src: d.thumbSrc || d.src,
              }));

        const toggleSelection = (id: string) => {
          const exists = selectedIds.includes(id);
          const nextIds = exists
            ? selectedIds.filter((item) => item !== id)
            : [...selectedIds, id];
          cms.updateSite({
            contactSheetIds: {
              ...(cms.site.contactSheetIds ?? {}),
              ...(isPhotos ? { photoIds: nextIds } : { designIds: nextIds }),
            },
          });
        };

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isPhotos ? 'Select Photography Contact Sheet Frames' : 'Select Design Contact Sheet Visuals'}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setContactSheetPicker(null)}
          >
            <div
              data-lenis-prevent
              className="max-h-[88vh] w-full max-w-4xl overflow-y-auto border-[1.5px] border-[var(--text-primary)] bg-[var(--bg-admin-card)] p-5 text-[var(--text-primary)] shadow-2xl sm:p-7"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
                <div>
                  <span className="font-archivo text-[10px] font-medium tracking-[0.12em] uppercase text-[var(--accent-primary)]">
                    Live Contact Sheet
                  </span>
                  <h2 className="mt-1 text-xl font-medium">
                    {isPhotos ? 'Select Photography Frames' : 'Select Design Visuals'}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Click images to add or remove them. Leave empty to use Auto (newest items).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        cms.updateSite({
                          contactSheetIds: {
                            ...(cms.site.contactSheetIds ?? {}),
                            ...(isPhotos ? { photoIds: [] } : { designIds: [] }),
                          },
                        });
                        showToast('Reset to Auto.');
                      }}
                      className="border border-[var(--border-rule)] px-3 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    >
                      Use Auto
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setContactSheetPicker(null)}
                    className="inline-flex items-center gap-1.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-3.5 py-2 font-archivo text-[10px] font-medium tracking-[0.08em] uppercase text-[var(--bg-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Done ({selectedIds.length > 0 ? selectedIds.length : 'Auto'})
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {candidates.map((item) => {
                  const orderIdx = selectedIds.indexOf(item.id);
                  const isSelected = orderIdx !== -1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleSelection(item.id)}
                      className={`group relative aspect-[4/5] overflow-hidden border-2 bg-[#0D0D0B] text-left transition-all ${
                        isSelected
                          ? 'border-[#D12424]'
                          : 'border-[var(--border-rule)] hover:border-[var(--text-primary)]'
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.label}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute bottom-2 left-2 bg-black/75 px-1.5 py-0.5 font-archivo text-[8px] font-medium tracking-[0.06em] uppercase text-white/85">
                        {item.badge}
                      </span>
                      {isSelected && (
                        <span className="absolute right-2 top-2 inline-flex items-center gap-1 bg-[#D12424] px-2 py-0.5 font-archivo text-[9px] font-medium uppercase text-white">
                          <Check className="h-3 w-3" />
                          #{orderIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
