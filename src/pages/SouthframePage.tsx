import { PhotoGalleryView } from '../components/photography/PhotoGalleryView';
import { SOUTHFRAME_META, SOUTHFRAME_PHOTOS } from '../data/southframe';

export function SouthframePage() {
  return (
    <PhotoGalleryView
      division="southframe"
      name={SOUTHFRAME_META.name}
      tagline={SOUTHFRAME_META.tagline}
      subtitle={SOUTHFRAME_META.subtitle}
      categories={SOUTHFRAME_META.categories}
      photos={SOUTHFRAME_PHOTOS}
      siblingLink={{
        name: 'Minindu Vithanage Photography',
        label: 'Personal, editorial portraiture, monochrome street & fine-art studies.',
        to: '/photography/minindu',
      }}
    />
  );
}
