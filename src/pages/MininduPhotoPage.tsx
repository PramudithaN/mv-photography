import { PhotoGalleryView } from '../components/photography/PhotoGalleryView';
import { MININDU_PHOTO_META, MININDU_PHOTOS } from '../data/minindu';

export function MininduPhotoPage() {
  return (
    <PhotoGalleryView
      division="minindu"
      name={MININDU_PHOTO_META.name}
      tagline={MININDU_PHOTO_META.tagline}
      subtitle={MININDU_PHOTO_META.subtitle}
      categories={MININDU_PHOTO_META.categories}
      photos={MININDU_PHOTOS}
      siblingLink={{
        name: 'Southframe Studio',
        label: 'Commercial campaigns, luxury horology, architecture & corporate events.',
        to: '/photography/southframe',
      }}
    />
  );
}
