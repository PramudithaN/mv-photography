import { PhotoGalleryView } from '../components/photography/PhotoGalleryView';
import { LegacyPhotoGalleryView } from '../legacy/photography/LegacyPhotoGalleryView';
import { MININDU_PHOTO_META } from '../data/minindu';
import { usePortfolio } from '../context/PortfolioContext';
import { useDesignVersion } from '../context/DesignVersionContext';

export function MininduPhotoPage() {
  const { mininduPhotos, site } = usePortfolio();
  const { designVersion } = useDesignVersion();
  const GalleryComponent = designVersion === 'previous' ? LegacyPhotoGalleryView : PhotoGalleryView;

  return (
    <GalleryComponent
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
