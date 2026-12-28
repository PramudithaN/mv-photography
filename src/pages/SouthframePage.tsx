import { PhotoGalleryView } from '../components/photography/PhotoGalleryView';
import { SOUTHFRAME_META } from '../data/southframe';
import { usePortfolio } from '../context/PortfolioContext';
import { SEO_CONFIG } from '../config/seo';
import { useSeo } from '../utils/seo';

export function SouthframePage() {
  const { southframePhotos, site } = usePortfolio();
  const studioName = site.studioName || SOUTHFRAME_META.name;

  useSeo({
    title: `${studioName} · Commercial & Event Photography`,
    description:
      'Southframes Studio by Minindu Vithanage: commercial campaigns, architectural photography, keynote & gala events, and luxury product shoots in Galle, Colombo, and worldwide.',
    keywords:
      'Southframes, Southframes Studio, Minindu Vithanage, commercial photographer Sri Lanka, event photography Colombo, architectural photography Galle, product photography Sri Lanka',
    path: '/photography/southframes',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: studioName, path: '/photography/southframes' },
    ],
    jsonLdNodes: [
      {
        '@type': 'CollectionPage',
        '@id': `${SEO_CONFIG.siteUrl}/photography/southframes#webpage`,
        url: `${SEO_CONFIG.siteUrl}/photography/southframes`,
        name: `${studioName} · Commercial & Event Photography`,
        description: SOUTHFRAME_META.subtitle,
        isPartOf: { '@id': SEO_CONFIG.ids.website },
        about: { '@id': SEO_CONFIG.ids.organization },
        breadcrumb: { '@id': `${SEO_CONFIG.siteUrl}/photography/southframes#breadcrumb` },
      },
    ],
  });

  return (
    <PhotoGalleryView
      division="southframe"
      name={studioName}
      tagline={SOUTHFRAME_META.tagline}
      subtitle={SOUTHFRAME_META.subtitle}
      categories={SOUTHFRAME_META.categories}
      photos={southframePhotos}
      siblingLink={{
        name: site.personalPhotoName,
        label: 'Personal, editorial portraiture, monochrome street & fine-art studies.',
        to: '/photography/minindu',
      }}
    />
  );
}
