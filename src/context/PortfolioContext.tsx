import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { SITE_INFO } from '../data/site';
import { SOUTHFRAME_PHOTOS } from '../data/southframe';
import { MININDU_PHOTOS } from '../data/minindu';
import { DESIGN_MOODBOARD_ITEMS, type MoodboardGroup, type MoodboardItem } from '../data/designMoodboards';
import { DESIGN_PROJECTS } from '../data/design';
import { CLIENTS, type ClientItem } from '../data/clients';
import { DEFAULT_GEAR, type GearItem } from '../data/gear';
import { createUuid, isSupabaseConfigured, isUuid, supabase } from '../lib/supabase';
import type { DesignProject, PhotoItem, PhotographyDivision } from '../types/portfolio';

export interface SocialLinkItem {
  id: string;
  label: string;
  handle: string;
  href: string;
}

export type { ClientItem, GearItem };

export interface DivisionCovers {
  design?: string;
  southframe?: string;
  minindu?: string;
}

export interface ContactSheetSelection {
  photoIds?: string[];
  designIds?: string[];
}

export interface DesignSettings {
  randomizeOrder?: boolean;
  customCategories?: MoodboardGroup[];
  itemSubCategories?: Record<string, string>;
  itemCustomCategories?: Record<string, string>;
}

export interface SiteSettings {
  brandWordmark: string;
  name: string;
  monogram: string;
  role: string;
  tagline: string;
  location: string;
  email: string;
  phone: string;
  studioName: string;
  personalPhotoName: string;
  bio: string;
  extendedBio: string;
  authorImage: string;
  socials: SocialLinkItem[];
  clients: ClientItem[];
  gear: GearItem[];
  divisionCovers?: DivisionCovers;
  contactSheetIds?: ContactSheetSelection;
  designSettings?: DesignSettings;
}

export interface PhotoAlbum {
  id: string;
  division: PhotographyDivision;
  name: string;
  description: string;
  year: string;
  coverPhotoId?: string;
  sortOrder?: number;
}

interface PortfolioStoreData {
  site: SiteSettings;
  albums: PhotoAlbum[];
  southframePhotos: PhotoItem[];
  mininduPhotos: PhotoItem[];
  designMoodboards: MoodboardItem[];
  designProjects: DesignProject[];
}

interface PortfolioContextValue extends PortfolioStoreData {
  isSupabaseEnabled: boolean;
  isLoading: boolean;
  syncError: string;
  updateSite: (patch: Partial<SiteSettings>) => void;
  addAlbum: (album: Omit<PhotoAlbum, 'id'>) => string;
  updateAlbum: (albumId: string, patch: Partial<Omit<PhotoAlbum, 'id' | 'division'>>) => void;
  reorderAlbums: (division: PhotographyDivision, orderedIds: string[]) => void;
  updateAlbumPhotosCategory: (division: PhotographyDivision, albumId: string, category: string) => void;
  deleteAlbum: (albumId: string) => void;
  setAlbumCover: (albumId: string, photoId: string) => void;
  addPhotos: (division: PhotographyDivision, items: PhotoItem[]) => void;
  updatePhoto: (division: PhotographyDivision, id: string, patch: Partial<PhotoItem>) => void;
  deletePhoto: (division: PhotographyDivision, id: string) => void;
  addMoodboardItems: (items: MoodboardItem[]) => void;
  updateMoodboardItem: (id: string, patch: Partial<Omit<MoodboardItem, 'id'>>) => void;
  bulkUpdateMoodboardItems: (ids: string[], patch: Partial<Omit<MoodboardItem, 'id'>>) => void;
  deleteMoodboardItem: (id: string) => void;
  upsertDesignProject: (project: DesignProject) => void;
  deleteDesignProject: (slug: string) => void;
  resetAllData: () => void;
}

const STORAGE_KEY = 'mv_portfolio_cms_v1';
const REMOTE_CACHE_KEY = 'mv_portfolio_swr_v1';

function readRemoteCache(): PortfolioStoreData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(REMOTE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PortfolioStoreData>;
    if (!parsed || !parsed.site || !Array.isArray(parsed.southframePhotos)) return null;
    return {
      site: {
        ...DEFAULT_DATA.site,
        ...parsed.site,
        socials: normalizeSocials(parsed.site.socials ?? []),
      },
      albums: Array.isArray(parsed.albums) ? parsed.albums : [],
      southframePhotos: Array.isArray(parsed.southframePhotos) ? parsed.southframePhotos : [],
      mininduPhotos: Array.isArray(parsed.mininduPhotos) ? parsed.mininduPhotos : [],
      designMoodboards: Array.isArray(parsed.designMoodboards) ? parsed.designMoodboards : [],
      designProjects: Array.isArray(parsed.designProjects) ? parsed.designProjects : [],
    };
  } catch {
    return null;
  }
}

function writeRemoteCache(next: PortfolioStoreData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

const DEFAULT_DATA: PortfolioStoreData = {
  site: {
    brandWordmark: 'MININDU.STUDIO',
    name: SITE_INFO.name,
    monogram: SITE_INFO.monogram,
    role: SITE_INFO.role,
    tagline: SITE_INFO.tagline,
    location: SITE_INFO.location,
    email: SITE_INFO.email,
    phone: SITE_INFO.phone,
    studioName: SITE_INFO.studioName,
    personalPhotoName: SITE_INFO.personalPhotoName,
    bio: SITE_INFO.bio,
    extendedBio: SITE_INFO.extendedBio,
    authorImage: MININDU_PHOTOS[3]?.src || '',
    socials: SITE_INFO.socials,
    clients: CLIENTS,
    gear: DEFAULT_GEAR,
  },
  albums: [
    {
      id: 'album-sf-featured',
      division: 'southframe',
      name: 'Commercial & Campaigns',
      description: 'Selected flagship commercial, product, and architectural frames.',
      year: '2026',
      coverPhotoId: SOUTHFRAME_PHOTOS[0]?.id,
    },
    {
      id: 'album-mv-featured',
      division: 'minindu',
      name: 'Personal & Editorial Studies',
      description: 'Portraiture, monochrome street studies, and quiet coastal light.',
      year: '2026',
      coverPhotoId: MININDU_PHOTOS[0]?.id,
    },
  ],
  southframePhotos: SOUTHFRAME_PHOTOS,
  mininduPhotos: MININDU_PHOTOS,
  designMoodboards: DESIGN_MOODBOARD_ITEMS,
  designProjects: DESIGN_PROJECTS,
};

const REMOTE_LOADING_DATA: PortfolioStoreData = {
  site: {
    ...DEFAULT_DATA.site,
    authorImage: '',
    clients: [],
  },
  albums: [],
  southframePhotos: [],
  mininduPhotos: [],
  designMoodboards: [],
  designProjects: [],
};

function loadLocalData(): PortfolioStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<PortfolioStoreData>;
    const mergedSite: SiteSettings = { ...DEFAULT_DATA.site, ...(parsed.site ?? {}) };
    mergedSite.socials = normalizeSocials(mergedSite.socials ?? []);
    return {
      site: mergedSite,
      albums: Array.isArray(parsed.albums) ? parsed.albums : DEFAULT_DATA.albums,
      southframePhotos: Array.isArray(parsed.southframePhotos)
        ? parsed.southframePhotos
        : DEFAULT_DATA.southframePhotos,
      mininduPhotos: Array.isArray(parsed.mininduPhotos)
        ? parsed.mininduPhotos
        : DEFAULT_DATA.mininduPhotos,
      designMoodboards: Array.isArray(parsed.designMoodboards)
        ? parsed.designMoodboards
        : DEFAULT_DATA.designMoodboards,
      designProjects: Array.isArray(parsed.designProjects)
        ? parsed.designProjects
        : DEFAULT_DATA.designProjects,
    };
  } catch {
    return DEFAULT_DATA;
  }
}

function mapSiteToDb(site: SiteSettings) {
  return {
    id: 'main',
    brand_wordmark: site.brandWordmark,
    name: site.name,
    monogram: site.monogram,
    role: site.role,
    tagline: site.tagline,
    location: site.location,
    email: site.email,
    phone: site.phone,
    studio_name: site.studioName,
    personal_photo_name: site.personalPhotoName,
    bio: site.bio,
    extended_bio: site.extendedBio,
    author_image: site.authorImage || '',
    socials: site.socials,
    clients: site.clients,
    gear: site.gear,
    division_covers: site.divisionCovers ?? {},
    contact_sheet_ids: site.contactSheetIds ?? {},
    design_settings: site.designSettings ?? {},
    updated_at: new Date().toISOString(),
  };
}

function normalizeExternalUrl(raw: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '#';
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeSocials(items: SocialLinkItem[]): SocialLinkItem[] {
  const seenIds = new Map<string, number>();
  return items.map((item, idx) => {
    const baseId = (item.id || item.label || `social-${idx}`).trim().toLowerCase();
    const count = seenIds.get(baseId) ?? 0;
    seenIds.set(baseId, count + 1);
    return {
      ...item,
      id: count === 0 ? baseId : `${baseId}-${count + 1}`,
      href: normalizeExternalUrl(item.href),
    };
  });
}

const DIVISION_COVERS_STORAGE_KEY = 'mv-division-covers';

function readStoredDivisionCovers(): DivisionCovers {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DIVISION_COVERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DivisionCovers;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredDivisionCovers(covers: DivisionCovers | undefined) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DIVISION_COVERS_STORAGE_KEY, JSON.stringify(covers ?? {}));
  } catch {
    // Ignore storage quota errors
  }
}

const CONTACT_SHEET_IDS_STORAGE_KEY = 'mv-contact-sheet-ids';

function readStoredContactSheetIds(): ContactSheetSelection {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CONTACT_SHEET_IDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ContactSheetSelection;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredContactSheetIds(selection: ContactSheetSelection | undefined) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONTACT_SHEET_IDS_STORAGE_KEY, JSON.stringify(selection ?? {}));
  } catch {
    // Ignore storage quota errors
  }
}

const DESIGN_SETTINGS_STORAGE_KEY = 'mv-design-settings';

function readStoredDesignSettings(): DesignSettings {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DESIGN_SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DesignSettings;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredDesignSettings(settings: DesignSettings | undefined) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DESIGN_SETTINGS_STORAGE_KEY, JSON.stringify(settings ?? {}));
  } catch {
    // Ignore storage quota errors
  }
}

function mapSiteFromDb(row: Record<string, unknown>, fallback: SiteSettings): SiteSettings {
  const dbCovers =
    row.division_covers && typeof row.division_covers === 'object'
      ? (row.division_covers as DivisionCovers)
      : undefined;
  const localCovers = readStoredDivisionCovers();
  const mergedCovers: DivisionCovers = {
    ...localCovers,
    ...(dbCovers ?? {}),
  };
  const dbContactSheet =
    row.contact_sheet_ids && typeof row.contact_sheet_ids === 'object'
      ? (row.contact_sheet_ids as ContactSheetSelection)
      : undefined;
  const localContactSheet = readStoredContactSheetIds();
  const mergedContactSheet: ContactSheetSelection = {
    ...localContactSheet,
    ...(dbContactSheet ?? {}),
  };
  const dbDesignSettings =
    row.design_settings && typeof row.design_settings === 'object'
      ? (row.design_settings as DesignSettings)
      : undefined;
  const localDesignSettings = readStoredDesignSettings();
  const mergedDesignSettings: DesignSettings = {
    ...localDesignSettings,
    ...(dbDesignSettings ?? {}),
    itemSubCategories: {
      ...(localDesignSettings.itemSubCategories ?? {}),
      ...(dbDesignSettings?.itemSubCategories ?? {}),
    },
    itemCustomCategories: {
      ...(localDesignSettings.itemCustomCategories ?? {}),
      ...(dbDesignSettings?.itemCustomCategories ?? {}),
    },
  };
  return {
    brandWordmark: (row.brand_wordmark as string) ?? fallback.brandWordmark,
    name: (row.name as string) ?? fallback.name,
    monogram: (row.monogram as string) ?? fallback.monogram,
    role: (row.role as string) ?? fallback.role,
    tagline: (row.tagline as string) ?? fallback.tagline,
    location: (row.location as string) ?? fallback.location,
    email: (row.email as string) ?? fallback.email,
    phone: (row.phone as string) ?? fallback.phone,
    studioName:
      typeof row.studio_name === 'string' && row.studio_name.trim() === 'Southframe'
        ? 'Southframes'
        : ((row.studio_name as string) ?? fallback.studioName),
    personalPhotoName: (row.personal_photo_name as string) ?? fallback.personalPhotoName,
    bio: (row.bio as string) ?? fallback.bio,
    extendedBio: (row.extended_bio as string) ?? fallback.extendedBio,
    authorImage:
      typeof row.author_image === 'string' && row.author_image.trim()
        ? row.author_image
        : fallback.authorImage,
    socials: normalizeSocials(
      Array.isArray(row.socials) ? (row.socials as SocialLinkItem[]) : fallback.socials
    ),
    clients:
      Array.isArray(row.clients) && row.clients.length > 0
        ? (row.clients as ClientItem[])
        : Array.isArray(row.clients)
          ? []
          : fallback.clients,
    gear:
      Array.isArray(row.gear) && row.gear.length > 0
        ? (row.gear as GearItem[])
        : fallback.gear,
    divisionCovers: mergedCovers,
    contactSheetIds: mergedContactSheet,
    designSettings: mergedDesignSettings,
  };
}

function mapAlbumFromDb(row: Record<string, unknown>): PhotoAlbum {
  return {
    id: String(row.id),
    division: row.division as PhotographyDivision,
    name: String(row.name ?? ''),
    description: String(row.description ?? ''),
    year: String(row.year ?? '2026'),
    coverPhotoId: row.cover_photo_id ? String(row.cover_photo_id) : undefined,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : undefined,
  };
}

function mapPhotoToDb(division: PhotographyDivision, item: PhotoItem) {
  return {
    id: isUuid(item.id) ? item.id : createUuid(),
    album_id: isUuid(item.albumId) ? item.albumId : null,
    division,
    frame_number: item.frameNumber,
    title: item.title,
    category: item.category,
    client_or_series: item.clientOrSeries,
    src: item.src,
    thumb_src: item.thumbSrc ?? null,
    alt: item.alt,
    aspect: item.aspect,
    description: item.description,
    exif: item.exif,
  };
}

function mapPhotoFromDb(row: Record<string, unknown>): PhotoItem {
  return {
    id: String(row.id),
    albumId: row.album_id ? String(row.album_id) : undefined,
    frameNumber: String(row.frame_number ?? 'FRM 01'),
    title: String(row.title ?? ''),
    category: String(row.category ?? 'Editorial'),
    clientOrSeries: String(row.client_or_series ?? ''),
    src: String(row.src ?? ''),
    thumbSrc: row.thumb_src ? String(row.thumb_src) : undefined,
    alt: String(row.alt ?? ''),
    aspect: (row.aspect as PhotoItem['aspect']) || 'portrait',
    description: String(row.description ?? ''),
    exif: (row.exif as PhotoItem['exif']) || {
      camera: '',
      lens: '',
      focalLength: '',
      aperture: '',
      shutter: '',
      iso: '',
      location: '',
      year: '',
    },
  };
}

function mapMoodboardToDb(item: MoodboardItem) {
  return {
    id: isUuid(item.id) ? item.id : createUuid(),
    title: item.title,
    category: item.category,
    category_label: item.categoryLabel,
    sub_category: item.subCategory ?? '',
    tools: item.tools,
    year: item.year,
    src: item.src,
    thumb_src: item.thumbSrc ?? null,
    alt: item.alt,
    aspect: item.aspect,
    notes: item.notes,
    swatches: item.swatches,
    case_study_slug: item.caseStudySlug ?? null,
  };
}

function mapMoodboardFromDb(
  row: Record<string, unknown>,
  designSettings?: DesignSettings
): MoodboardItem {
  const id = String(row.id);
  const overrideCat = designSettings?.itemCustomCategories?.[id];
  const overrideSub = designSettings?.itemSubCategories?.[id];
  const rawSub = row.sub_category ? String(row.sub_category).trim() : '';
  return {
    id,
    title: String(row.title ?? ''),
    category: overrideCat || (row.category as MoodboardItem['category']),
    categoryLabel: String(row.category_label ?? ''),
    subCategory: overrideSub || rawSub || undefined,
    tools: String(row.tools ?? 'Photoshop'),
    year: String(row.year ?? '2026'),
    src: String(row.src ?? ''),
    thumbSrc: row.thumb_src ? String(row.thumb_src) : undefined,
    alt: String(row.alt ?? ''),
    aspect: (row.aspect as MoodboardItem['aspect']) || 'landscape',
    notes: String(row.notes ?? ''),
    swatches: Array.isArray(row.swatches)
      ? (row.swatches as string[])
      : ['#0A0A0A', '#D12424', '#EFEEEB'],
    caseStudySlug: row.case_study_slug ? String(row.case_study_slug) : undefined,
  };
}

function mapProjectToDb(project: DesignProject) {
  return {
    slug: project.slug,
    index: project.index,
    title: project.title,
    subtitle: project.subtitle,
    category: project.category,
    year: project.year,
    client: project.client,
    role: project.role,
    deliverables: project.deliverables,
    cover_image: project.coverImage,
    summary: project.summary,
    challenge: project.challenge,
    approach: project.approach,
    outcome: project.outcome,
    metrics: project.metrics,
    plates: project.plates,
  };
}

function mapProjectFromDb(row: Record<string, unknown>): DesignProject {
  return {
    slug: String(row.slug),
    index: String(row.index ?? '01'),
    title: String(row.title ?? ''),
    subtitle: String(row.subtitle ?? ''),
    category: (row.category as DesignProject['category']) || 'Brand Identity',
    year: String(row.year ?? '2026'),
    client: String(row.client ?? ''),
    role: String(row.role ?? ''),
    deliverables: Array.isArray(row.deliverables) ? (row.deliverables as string[]) : [],
    coverImage: String(row.cover_image ?? ''),
    summary: String(row.summary ?? ''),
    challenge: String(row.challenge ?? ''),
    approach: String(row.approach ?? ''),
    outcome: String(row.outcome ?? ''),
    metrics: Array.isArray(row.metrics) ? (row.metrics as DesignProject['metrics']) : [],
    plates: Array.isArray(row.plates) ? (row.plates as DesignProject['plates']) : [],
  };
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const initialRemoteCache = isSupabaseConfigured ? readRemoteCache() : null;
  const [data, setData] = useState<PortfolioStoreData>(() =>
    isSupabaseConfigured ? (initialRemoteCache ?? REMOTE_LOADING_DATA) : loadLocalData()
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    isSupabaseConfigured && !initialRemoteCache
  );
  const [syncError, setSyncError] = useState<string>('');

  // Persist locally only when running in mock mode
  useEffect(() => {
    if (isSupabaseConfigured) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota warnings during large mock sessions
    }
  }, [data]);

  // Hydrate from Supabase when configured
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let cancelled = false;

    async function loadFromSupabase() {
      if (!readRemoteCache()) {
        setIsLoading(true);
      }
      setSyncError('');
      try {
        const [siteRes, albumsOrderedRes, photosRes, moodboardsRes, projectsRes] = await Promise.all([
          client.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
          client
            .from('photo_albums')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false }),
          client.from('photos').select('*').order('created_at', { ascending: false }),
          client.from('design_moodboards').select('*').order('created_at', { ascending: false }),
          client.from('design_projects').select('*').order('created_at', { ascending: false }),
        ]);

        // Fallback if live database has not yet added the sort_order column
        const albumsRes =
          albumsOrderedRes.error && albumsOrderedRes.error.message.includes('sort_order')
            ? await client.from('photo_albums').select('*').order('created_at', { ascending: false })
            : albumsOrderedRes;

        if (cancelled) return;

        const firstError =
          siteRes.error || albumsRes.error || photosRes.error || moodboardsRes.error || projectsRes.error;
        if (firstError) {
          setSyncError(firstError.message);
        }

        const remoteAlbums = (albumsRes.data ?? []).map((r) =>
          mapAlbumFromDb(r as Record<string, unknown>)
        );
        const remotePhotos = photosRes.data ?? [];
        const remoteSouthframe = remotePhotos
          .filter((r) => r.division === 'southframe')
          .map((r) => mapPhotoFromDb(r as Record<string, unknown>));
        const remoteMinindu = remotePhotos
          .filter((r) => r.division === 'minindu')
          .map((r) => mapPhotoFromDb(r as Record<string, unknown>));
        const resolvedSite = siteRes.data
          ? mapSiteFromDb(siteRes.data as Record<string, unknown>, DEFAULT_DATA.site)
          : {
              ...DEFAULT_DATA.site,
              designSettings: readStoredDesignSettings(),
            };
        const remoteMoodboards = (moodboardsRes.data ?? []).map((r) =>
          mapMoodboardFromDb(r as Record<string, unknown>, resolvedSite.designSettings)
        );
        const remoteProjects = (projectsRes.data ?? []).map((r) =>
          mapProjectFromDb(r as Record<string, unknown>)
        );

        const nextStore: PortfolioStoreData = {
          site: resolvedSite,
          albums: remoteAlbums,
          southframePhotos: remoteSouthframe,
          mininduPhotos: remoteMinindu,
          designMoodboards: remoteMoodboards,
          designProjects: remoteProjects,
        };
        setData(nextStore);
        writeRemoteCache(nextStore);
      } catch (err) {
        if (!cancelled) {
          setSyncError(err instanceof Error ? err.message : 'Failed to load data from Supabase.');
          setData(DEFAULT_DATA);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadFromSupabase();
    return () => {
      cancelled = true;
    };
  }, []);

  const reportError = (context: string, message: string) => {
    setSyncError(`${context}: ${message}`);
    console.error(`[Supabase] ${context}:`, message);
  };

  const value: PortfolioContextValue = {
    ...data,
    isSupabaseEnabled: isSupabaseConfigured,
    isLoading,
    syncError,
    updateSite: (patch) => {
      setData((prev) => {
        const nextSite = { ...prev.site, ...patch };
        if (patch.divisionCovers !== undefined) {
          writeStoredDivisionCovers(nextSite.divisionCovers);
        }
        if (patch.contactSheetIds !== undefined) {
          writeStoredContactSheetIds(nextSite.contactSheetIds);
        }
        if (patch.designSettings !== undefined) {
          writeStoredDesignSettings(nextSite.designSettings);
        }
        if (supabase) {
          const payload = mapSiteToDb(nextSite);
          void supabase
            .from('site_settings')
            .upsert(payload)
            .then(({ error }) => {
              if (!error) return;
              const msg = error.message.toLowerCase();
              if (
                (msg.includes('division_covers') ||
                  msg.includes('contact_sheet_ids') ||
                  msg.includes('design_settings')) &&
                supabase
              ) {
                const missingFields = [
                  msg.includes('division_covers') && 'division_covers',
                  msg.includes('contact_sheet_ids') && 'contact_sheet_ids',
                  msg.includes('design_settings') && 'design_settings',
                ].filter(Boolean);
                const fallbackPayload = { ...payload } as Record<string, unknown>;
                if (msg.includes('division_covers')) delete fallbackPayload.division_covers;
                if (msg.includes('contact_sheet_ids')) delete fallbackPayload.contact_sheet_ids;
                if (msg.includes('design_settings')) delete fallbackPayload.design_settings;
                void supabase
                  .from('site_settings')
                  .upsert(fallbackPayload)
                  .then(({ error: retryErr }) => {
                    if (retryErr) {
                      reportError('Save site settings', retryErr.message);
                      return;
                    }
                    if (missingFields.length > 0) {
                      reportError(
                        'Save site settings',
                        `The live site_settings table is missing ${missingFields.join(', ')}. Apply supabase/migrations/20261223_add_homepage_settings.sql, then save again. This update was not saved to the database.`
                      );
                    }
                  });
                return;
              }
              reportError('Save site settings', error.message);
            });
        }
        return { ...prev, site: nextSite };
      });
    },
    addAlbum: (album) => {
      const id = isSupabaseConfigured ? createUuid() : `album-${Date.now()}`;
      const created: PhotoAlbum = { ...album, id };
      setData((prev) => ({
        ...prev,
        albums: [created, ...prev.albums],
      }));
      if (supabase) {
        void supabase
          .from('photo_albums')
          .insert({
            id,
            division: album.division,
            name: album.name,
            description: album.description,
            year: album.year,
            cover_photo_id: isUuid(album.coverPhotoId) ? album.coverPhotoId : null,
          })
          .then(({ error }) => {
            if (error) reportError('Create album', error.message);
          });
      }
      return id;
    },
    updateAlbum: (albumId, patch) => {
      setData((prev) => ({
        ...prev,
        albums: prev.albums.map((a) => (a.id === albumId ? { ...a, ...patch } : a)),
      }));
      if (supabase && isUuid(albumId)) {
        const dbPatch: Record<string, unknown> = {};
        if (patch.name !== undefined) dbPatch.name = patch.name;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (patch.year !== undefined) dbPatch.year = patch.year;
        if (patch.coverPhotoId !== undefined) {
          dbPatch.cover_photo_id = isUuid(patch.coverPhotoId) ? patch.coverPhotoId : null;
        }
        if (Object.keys(dbPatch).length > 0) {
          void supabase
            .from('photo_albums')
            .update(dbPatch)
            .eq('id', albumId)
            .then(({ error }) => {
              if (error) reportError('Update album', error.message);
            });
        }
      }
    },
    reorderAlbums: (division, orderedIds) => {
      setData((prev) => {
        const divisionMap = new Map(
          prev.albums.filter((a) => a.division === division).map((a) => [a.id, a])
        );
        const reorderedDivision: PhotoAlbum[] = [];
        orderedIds.forEach((id, idx) => {
          const alb = divisionMap.get(id);
          if (alb) {
            reorderedDivision.push({ ...alb, sortOrder: idx });
            divisionMap.delete(id);
          }
        });
        for (const leftover of divisionMap.values()) {
          reorderedDivision.push({ ...leftover, sortOrder: reorderedDivision.length });
        }
        const otherAlbums = prev.albums.filter((a) => a.division !== division);
        return {
          ...prev,
          albums: [...reorderedDivision, ...otherAlbums],
        };
      });
      if (supabase) {
        const client = supabase;
        void Promise.all(
          orderedIds
            .map((id, idx) => ({ id, idx }))
            .filter(({ id }) => isUuid(id))
            .map(({ id, idx }) =>
              client.from('photo_albums').update({ sort_order: idx }).eq('id', id)
            )
        ).then((results) => {
          const firstErr = results.find((r) => r.error)?.error;
          if (firstErr) {
            reportError('Reorder albums', firstErr.message);
          }
        });
      }
    },
    updateAlbumPhotosCategory: (division, albumId, category) => {
      const cleanCategory = category.trim();
      if (!cleanCategory) return;
      setData((prev) =>
        division === 'southframe'
          ? {
              ...prev,
              southframePhotos: prev.southframePhotos.map((p) =>
                p.albumId === albumId ? { ...p, category: cleanCategory } : p
              ),
            }
          : {
              ...prev,
              mininduPhotos: prev.mininduPhotos.map((p) =>
                p.albumId === albumId ? { ...p, category: cleanCategory } : p
              ),
            }
      );
      if (supabase && isUuid(albumId)) {
        void supabase
          .from('photos')
          .update({ category: cleanCategory })
          .eq('album_id', albumId)
          .eq('division', division)
          .then(({ error }) => {
            if (error) reportError('Update album photos category', error.message);
          });
      }
    },
    deleteAlbum: (albumId) => {
      setData((prev) => ({
        ...prev,
        albums: prev.albums.filter((a) => a.id !== albumId),
      }));
      if (supabase && isUuid(albumId)) {
        void supabase
          .from('photo_albums')
          .delete()
          .eq('id', albumId)
          .then(({ error }) => {
            if (error) reportError('Delete album', error.message);
          });
      }
    },
    setAlbumCover: (albumId, photoId) => {
      setData((prev) => ({
        ...prev,
        albums: prev.albums.map((a) => (a.id === albumId ? { ...a, coverPhotoId: photoId } : a)),
      }));
      if (supabase && isUuid(albumId) && isUuid(photoId)) {
        void supabase
          .from('photo_albums')
          .update({ cover_photo_id: photoId })
          .eq('id', albumId)
          .then(({ error }) => {
            if (error) reportError('Set album cover', error.message);
          });
      }
    },
    addPhotos: (division, items) => {
      const normalized = items.map((item) =>
        isSupabaseConfigured && !isUuid(item.id) ? { ...item, id: createUuid() } : item
      );
      setData((prev) =>
        division === 'southframe'
          ? { ...prev, southframePhotos: [...normalized, ...prev.southframePhotos] }
          : { ...prev, mininduPhotos: [...normalized, ...prev.mininduPhotos] }
      );
      if (supabase && normalized.length > 0) {
        void supabase
          .from('photos')
          .insert(normalized.map((item) => mapPhotoToDb(division, item)))
          .then(({ error }) => {
            if (error) reportError('Add photos', error.message);
          });
      }
    },
    updatePhoto: (division, id, patch) => {
      setData((prev) =>
        division === 'southframe'
          ? {
              ...prev,
              southframePhotos: prev.southframePhotos.map((p) =>
                p.id === id ? { ...p, ...patch } : p
              ),
            }
          : {
              ...prev,
              mininduPhotos: prev.mininduPhotos.map((p) =>
                p.id === id ? { ...p, ...patch } : p
              ),
            }
      );
      if (supabase && isUuid(id)) {
        const dbPatch: Record<string, unknown> = {};
        if (patch.albumId !== undefined) dbPatch.album_id = isUuid(patch.albumId) ? patch.albumId : null;
        if (patch.frameNumber !== undefined) dbPatch.frame_number = patch.frameNumber;
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.category !== undefined) dbPatch.category = patch.category;
        if (patch.clientOrSeries !== undefined) dbPatch.client_or_series = patch.clientOrSeries;
        if (patch.src !== undefined) dbPatch.src = patch.src;
        if (patch.thumbSrc !== undefined) dbPatch.thumb_src = patch.thumbSrc;
        if (patch.alt !== undefined) dbPatch.alt = patch.alt;
        if (patch.aspect !== undefined) dbPatch.aspect = patch.aspect;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (patch.exif !== undefined) dbPatch.exif = patch.exif;
        if (Object.keys(dbPatch).length > 0) {
          void supabase
            .from('photos')
            .update(dbPatch)
            .eq('id', id)
            .then(({ error }) => {
              if (error) reportError('Update photo', error.message);
            });
        }
      }
    },
    deletePhoto: (division, id) => {
      setData((prev) =>
        division === 'southframe'
          ? { ...prev, southframePhotos: prev.southframePhotos.filter((p) => p.id !== id) }
          : { ...prev, mininduPhotos: prev.mininduPhotos.filter((p) => p.id !== id) }
      );
      if (supabase && isUuid(id)) {
        void supabase
          .from('photos')
          .delete()
          .eq('id', id)
          .then(({ error }) => {
            if (error) reportError('Delete photo', error.message);
          });
      }
    },
    addMoodboardItems: (items) => {
      const normalized = items.map((item) =>
        isSupabaseConfigured && !isUuid(item.id) ? { ...item, id: createUuid() } : item
      );
      const nextSubOverrides: Record<string, string> = {};
      const nextCatOverrides: Record<string, string> = {};
      normalized.forEach((item) => {
        if (item.subCategory) nextSubOverrides[item.id] = item.subCategory;
        if (!['manipulations', 'flyers', 'logos'].includes(item.category)) {
          nextCatOverrides[item.id] = item.category;
        }
      });

      setData((prev) => {
        const mergedSettings: DesignSettings = {
          ...(prev.site.designSettings ?? {}),
          itemSubCategories: {
            ...(prev.site.designSettings?.itemSubCategories ?? {}),
            ...nextSubOverrides,
          },
          itemCustomCategories: {
            ...(prev.site.designSettings?.itemCustomCategories ?? {}),
            ...nextCatOverrides,
          },
        };
        if (Object.keys(nextSubOverrides).length > 0 || Object.keys(nextCatOverrides).length > 0) {
          writeStoredDesignSettings(mergedSettings);
        }
        return {
          ...prev,
          site: { ...prev.site, designSettings: mergedSettings },
          designMoodboards: [...normalized, ...prev.designMoodboards],
        };
      });

      if (supabase && normalized.length > 0) {
        const rows = normalized.map(mapMoodboardToDb);
        void supabase
          .from('design_moodboards')
          .insert(rows)
          .then(({ error }) => {
            if (!error) return;
            const msg = error.message.toLowerCase();
            if ((msg.includes('sub_category') || msg.includes('check constraint') || msg.includes('category')) && supabase) {
              const fallbackRows = rows.map(({ sub_category: _s, ...rest }) => ({
                ...rest,
                category: ['manipulations', 'flyers', 'logos'].includes(rest.category)
                  ? rest.category
                  : 'manipulations',
              }));
              void supabase
                .from('design_moodboards')
                .insert(fallbackRows)
                .then(({ error: retryErr }) => {
                  if (retryErr) reportError('Add design works', retryErr.message);
                });
              return;
            }
            reportError('Add design works', error.message);
          });
      }
    },
    updateMoodboardItem: (id, patch) => {
      setData((prev) => {
        const nextSub = { ...(prev.site.designSettings?.itemSubCategories ?? {}) };
        const nextCat = { ...(prev.site.designSettings?.itemCustomCategories ?? {}) };
        let settingsChanged = false;
        if (patch.subCategory !== undefined) {
          settingsChanged = true;
          if (patch.subCategory) nextSub[id] = patch.subCategory;
          else delete nextSub[id];
        }
        if (patch.category !== undefined) {
          settingsChanged = true;
          if (!['manipulations', 'flyers', 'logos'].includes(patch.category)) {
            nextCat[id] = patch.category;
          } else {
            delete nextCat[id];
          }
        }
        const mergedSettings: DesignSettings = settingsChanged
          ? {
              ...(prev.site.designSettings ?? {}),
              itemSubCategories: nextSub,
              itemCustomCategories: nextCat,
            }
          : (prev.site.designSettings ?? {});
        if (settingsChanged) writeStoredDesignSettings(mergedSettings);
        return {
          ...prev,
          site: settingsChanged ? { ...prev.site, designSettings: mergedSettings } : prev.site,
          designMoodboards: prev.designMoodboards.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        };
      });
      if (supabase && isUuid(id)) {
        const dbPatch: Record<string, unknown> = {};
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.category !== undefined) dbPatch.category = patch.category;
        if (patch.categoryLabel !== undefined) dbPatch.category_label = patch.categoryLabel;
        if (patch.subCategory !== undefined) dbPatch.sub_category = patch.subCategory;
        if (patch.tools !== undefined) dbPatch.tools = patch.tools;
        if (patch.year !== undefined) dbPatch.year = patch.year;
        if (patch.notes !== undefined) dbPatch.notes = patch.notes;
        if (patch.alt !== undefined) dbPatch.alt = patch.alt;
        if (patch.aspect !== undefined) dbPatch.aspect = patch.aspect;
        if (Object.keys(dbPatch).length > 0) {
          void supabase
            .from('design_moodboards')
            .update(dbPatch)
            .eq('id', id)
            .then(({ error }) => {
              if (!error) return;
              const msg = error.message.toLowerCase();
              if ((msg.includes('sub_category') || msg.includes('check constraint') || msg.includes('category')) && supabase) {
                const { sub_category: _s, ...fallbackPatch } = dbPatch;
                if (
                  typeof fallbackPatch.category === 'string' &&
                  !['manipulations', 'flyers', 'logos'].includes(fallbackPatch.category)
                ) {
                  fallbackPatch.category = 'manipulations';
                }
                if (Object.keys(fallbackPatch).length > 0) {
                  void supabase
                    .from('design_moodboards')
                    .update(fallbackPatch)
                    .eq('id', id)
                    .then(({ error: retryErr }) => {
                      if (retryErr) reportError('Update design work', retryErr.message);
                    });
                }
                return;
              }
              reportError('Update design work', error.message);
            });
        }
      }
    },
    bulkUpdateMoodboardItems: (ids, patch) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setData((prev) => {
        const nextSub = { ...(prev.site.designSettings?.itemSubCategories ?? {}) };
        const nextCat = { ...(prev.site.designSettings?.itemCustomCategories ?? {}) };
        let settingsChanged = false;
        ids.forEach((id) => {
          if (patch.subCategory !== undefined) {
            settingsChanged = true;
            if (patch.subCategory) nextSub[id] = patch.subCategory;
            else delete nextSub[id];
          }
          if (patch.category !== undefined) {
            settingsChanged = true;
            if (!['manipulations', 'flyers', 'logos'].includes(patch.category)) {
              nextCat[id] = patch.category;
            } else {
              delete nextCat[id];
            }
          }
        });
        const mergedSettings: DesignSettings = settingsChanged
          ? {
              ...(prev.site.designSettings ?? {}),
              itemSubCategories: nextSub,
              itemCustomCategories: nextCat,
            }
          : (prev.site.designSettings ?? {});
        if (settingsChanged) writeStoredDesignSettings(mergedSettings);
        return {
          ...prev,
          site: settingsChanged ? { ...prev.site, designSettings: mergedSettings } : prev.site,
          designMoodboards: prev.designMoodboards.map((m) =>
            idSet.has(m.id) ? { ...m, ...patch } : m
          ),
        };
      });

      const uuidIds = ids.filter((id) => isUuid(id));
      if (supabase && uuidIds.length > 0) {
        const dbPatch: Record<string, unknown> = {};
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.category !== undefined) dbPatch.category = patch.category;
        if (patch.categoryLabel !== undefined) dbPatch.category_label = patch.categoryLabel;
        if (patch.subCategory !== undefined) dbPatch.sub_category = patch.subCategory;
        if (patch.tools !== undefined) dbPatch.tools = patch.tools;
        if (patch.year !== undefined) dbPatch.year = patch.year;
        if (patch.notes !== undefined) dbPatch.notes = patch.notes;
        if (patch.alt !== undefined) dbPatch.alt = patch.alt;
        if (patch.aspect !== undefined) dbPatch.aspect = patch.aspect;
        if (Object.keys(dbPatch).length > 0) {
          void supabase
            .from('design_moodboards')
            .update(dbPatch)
            .in('id', uuidIds)
            .then(({ error }) => {
              if (!error) return;
              const msg = error.message.toLowerCase();
              if ((msg.includes('sub_category') || msg.includes('check constraint') || msg.includes('category')) && supabase) {
                const { sub_category: _s, ...fallbackPatch } = dbPatch;
                if (
                  typeof fallbackPatch.category === 'string' &&
                  !['manipulations', 'flyers', 'logos'].includes(fallbackPatch.category)
                ) {
                  fallbackPatch.category = 'manipulations';
                }
                if (Object.keys(fallbackPatch).length > 0) {
                  void supabase
                    .from('design_moodboards')
                    .update(fallbackPatch)
                    .in('id', uuidIds)
                    .then(({ error: retryErr }) => {
                      if (retryErr) reportError('Bulk update design works', retryErr.message);
                    });
                }
                return;
              }
              reportError('Bulk update design works', error.message);
            });
        }
      }
    },
    deleteMoodboardItem: (id) => {
      setData((prev) => ({
        ...prev,
        designMoodboards: prev.designMoodboards.filter((m) => m.id !== id),
      }));
      if (supabase && isUuid(id)) {
        void supabase
          .from('design_moodboards')
          .delete()
          .eq('id', id)
          .then(({ error }) => {
            if (error) reportError('Delete design work', error.message);
          });
      }
    },
    upsertDesignProject: (project) => {
      setData((prev) => {
        const exists = prev.designProjects.some((p) => p.slug === project.slug);
        return {
          ...prev,
          designProjects: exists
            ? prev.designProjects.map((p) => (p.slug === project.slug ? project : p))
            : [project, ...prev.designProjects],
        };
      });
      if (supabase) {
        void supabase
          .from('design_projects')
          .upsert(mapProjectToDb(project))
          .then(({ error }) => {
            if (error) reportError('Save case study', error.message);
          });
      }
    },
    deleteDesignProject: (slug) => {
      setData((prev) => ({
        ...prev,
        designProjects: prev.designProjects.filter((p) => p.slug !== slug),
      }));
      if (supabase) {
        void supabase
          .from('design_projects')
          .delete()
          .eq('slug', slug)
          .then(({ error }) => {
            if (error) reportError('Delete case study', error.message);
          });
      }
    },
    resetAllData: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore
      }
      setData(DEFAULT_DATA);
    },
  };

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return ctx;
}
