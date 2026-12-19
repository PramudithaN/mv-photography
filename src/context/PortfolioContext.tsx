import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { SITE_INFO } from '../data/site';
import { SOUTHFRAME_PHOTOS } from '../data/southframe';
import { MININDU_PHOTOS } from '../data/minindu';
import { DESIGN_MOODBOARD_ITEMS, type MoodboardItem } from '../data/designMoodboards';
import { DESIGN_PROJECTS } from '../data/design';
import type { DesignProject, PhotoItem, PhotographyDivision } from '../types/portfolio';

export interface SocialLinkItem {
  id: string;
  label: string;
  handle: string;
  href: string;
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
}

export interface PhotoAlbum {
  id: string;
  division: PhotographyDivision;
  name: string;
  description: string;
  year: string;
  coverPhotoId?: string;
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
  updateSite: (patch: Partial<SiteSettings>) => void;
  addAlbum: (album: Omit<PhotoAlbum, 'id'>) => void;
  deleteAlbum: (albumId: string) => void;
  setAlbumCover: (albumId: string, photoId: string) => void;
  addPhotos: (division: PhotographyDivision, items: PhotoItem[]) => void;
  updatePhoto: (division: PhotographyDivision, id: string, patch: Partial<PhotoItem>) => void;
  deletePhoto: (division: PhotographyDivision, id: string) => void;
  addMoodboardItems: (items: MoodboardItem[]) => void;
  deleteMoodboardItem: (id: string) => void;
  upsertDesignProject: (project: DesignProject) => void;
  deleteDesignProject: (slug: string) => void;
  resetAllData: () => void;
}

const STORAGE_KEY = 'mv_portfolio_cms_v1';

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

function loadInitialData(): PortfolioStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<PortfolioStoreData>;
    return {
      site: { ...DEFAULT_DATA.site, ...(parsed.site ?? {}) },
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

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortfolioStoreData>(() => loadInitialData());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota warnings during large mock sessions
    }
  }, [data]);

  const value: PortfolioContextValue = {
    ...data,
    updateSite: (patch) =>
      setData((prev) => ({ ...prev, site: { ...prev.site, ...patch } })),
    addAlbum: (album) =>
      setData((prev) => ({
        ...prev,
        albums: [{ ...album, id: `album-${Date.now()}` }, ...prev.albums],
      })),
    deleteAlbum: (albumId) =>
      setData((prev) => ({
        ...prev,
        albums: prev.albums.filter((a) => a.id !== albumId),
      })),
    setAlbumCover: (albumId, photoId) =>
      setData((prev) => ({
        ...prev,
        albums: prev.albums.map((a) => (a.id === albumId ? { ...a, coverPhotoId: photoId } : a)),
      })),
    addPhotos: (division, items) =>
      setData((prev) =>
        division === 'southframe'
          ? { ...prev, southframePhotos: [...items, ...prev.southframePhotos] }
          : { ...prev, mininduPhotos: [...items, ...prev.mininduPhotos] }
      ),
    updatePhoto: (division, id, patch) =>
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
      ),
    deletePhoto: (division, id) =>
      setData((prev) =>
        division === 'southframe'
          ? { ...prev, southframePhotos: prev.southframePhotos.filter((p) => p.id !== id) }
          : { ...prev, mininduPhotos: prev.mininduPhotos.filter((p) => p.id !== id) }
      ),
    addMoodboardItems: (items) =>
      setData((prev) => ({
        ...prev,
        designMoodboards: [...items, ...prev.designMoodboards],
      })),
    deleteMoodboardItem: (id) =>
      setData((prev) => ({
        ...prev,
        designMoodboards: prev.designMoodboards.filter((m) => m.id !== id),
      })),
    upsertDesignProject: (project) =>
      setData((prev) => {
        const exists = prev.designProjects.some((p) => p.slug === project.slug);
        return {
          ...prev,
          designProjects: exists
            ? prev.designProjects.map((p) => (p.slug === project.slug ? project : p))
            : [project, ...prev.designProjects],
        };
      }),
    deleteDesignProject: (slug) =>
      setData((prev) => ({
        ...prev,
        designProjects: prev.designProjects.filter((p) => p.slug !== slug),
      })),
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
