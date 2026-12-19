import { PhotoGalleryView } from '../components/photography/PhotoGalleryView';
import { SOUTHFRAME_META } from '../data/southframe';
import { usePortfolio } from '../context/PortfolioContext';

export function SouthframePage() {
  const { southframePhotos, site } = usePortfolio();

  return (
    <PhotoGalleryView
      division="southframe"
      name={site.studioName || SOUTHFRAME_META.name}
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
