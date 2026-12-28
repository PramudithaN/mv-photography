import { PhotoGalleryView } from '../components/photography/PhotoGalleryView';
import { MININDU_PHOTO_META } from '../data/minindu';
import { usePortfolio } from '../context/PortfolioContext';
import { SEO_CONFIG } from '../config/seo';
import { useSeo } from '../utils/seo';

export function MininduPhotoPage() {
  const { mininduPhotos, site } = usePortfolio();
  const galleryName = site.personalPhotoName || MININDU_PHOTO_META.name;

  useSeo({
    title: galleryName,
    description:
      'Minindu Vithanage Photography: personal editorial portraiture, wedding, birthday, and university convocation sessions, monochrome street studies, and fine-art prints in Sri Lanka.',
    keywords:
      'Minindu Vithanage Photography, Minindu Vithanage, Sri Lankan photographer, convocation photography Sri Lanka, wedding photographer Galle, portrait photographer Colombo, editorial photography',
    path: '/photography/minindu',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: galleryName, path: '/photography/minindu' },
    ],
    jsonLdNodes: [
      {
        '@type': 'CollectionPage',
        '@id': `${SEO_CONFIG.siteUrl}/photography/minindu#webpage`,
        url: `${SEO_CONFIG.siteUrl}/photography/minindu`,
        name: galleryName,
        description: MININDU_PHOTO_META.subtitle,
        isPartOf: { '@id': SEO_CONFIG.ids.website },
        about: { '@id': SEO_CONFIG.ids.person },
        breadcrumb: { '@id': `${SEO_CONFIG.siteUrl}/photography/minindu#breadcrumb` },
      },
    ],
  });

  return (
    <PhotoGalleryView
      division="minindu"
      name={galleryName}
      tagline={MININDU_PHOTO_META.tagline}
      subtitle={MININDU_PHOTO_META.subtitle}
      categories={MININDU_PHOTO_META.categories}
      photos={mininduPhotos}
      siblingLink={{
        name: site.studioName,
        label: 'Commercial campaigns, architectural spaces, keynote & gala events.',
        to: '/photography/southframes',
      }}
    />
  );
}
