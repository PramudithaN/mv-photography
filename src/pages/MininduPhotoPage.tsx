import { PhotoGalleryView } from '../components/photography/PhotoGalleryView';
import { MININDU_PHOTO_META } from '../data/minindu';
import { usePortfolio } from '../context/PortfolioContext';

export function MininduPhotoPage() {
  const { mininduPhotos, site } = usePortfolio();

  return (
    <PhotoGalleryView
      division="minindu"
      name={site.personalPhotoName || MININDU_PHOTO_META.name}
      tagline={MININDU_PHOTO_META.tagline}
      subtitle={MININDU_PHOTO_META.subtitle}
      categories={MININDU_PHOTO_META.categories}
      photos={mininduPhotos}
      siblingLink={{
        name: site.studioName,
        label: 'Commercial campaigns, architectural spaces, keynote & gala events.',
        to: '/photography/southframe',
      }}
    />
  );
}
