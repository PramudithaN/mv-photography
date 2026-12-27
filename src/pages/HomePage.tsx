import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { UnifiedCameraHome } from '../components/home/UnifiedCameraHome';
import { scrollToHomeSection } from '../utils/scrollToSection';
import { SEO_CONFIG } from '../config/seo';
import { useSeo } from '../utils/seo';

export function HomePage() {
  const { hash } = useLocation();

  useSeo({
    title: SEO_CONFIG.defaultTitle,
    description: SEO_CONFIG.defaultDescription,
    path: '/',
    breadcrumbs: [{ name: 'Home', path: '/' }],
    jsonLdNodes: [
      {
        '@type': 'ProfilePage',
        '@id': `${SEO_CONFIG.siteUrl}/#webpage`,
        url: `${SEO_CONFIG.siteUrl}/`,
        name: SEO_CONFIG.defaultTitle,
        description: SEO_CONFIG.defaultDescription,
        isPartOf: { '@id': SEO_CONFIG.ids.website },
        mainEntity: { '@id': SEO_CONFIG.ids.person },
        breadcrumb: { '@id': `${SEO_CONFIG.siteUrl}/#breadcrumb` },
      },
      {
        '@type': 'ProfessionalService',
        '@id': `${SEO_CONFIG.siteUrl}/#service`,
        name: `${SEO_CONFIG.siteName} · Design & Photography`,
        serviceType: [
          'Brand Identity Design',
          'UI/UX Design',
          'Photo Manipulation',
          'Commercial Photography',
          'Wedding & Event Photography',
          'Convocation Photography',
          'Editorial Portraiture',
        ],
        provider: { '@id': SEO_CONFIG.ids.person },
        areaServed: 'Worldwide',
        url: `${SEO_CONFIG.siteUrl}/`,
      },
    ],
  });

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      scrollToHomeSection(id, 'smooth');
    }, 100);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <main>
      <UnifiedCameraHome />
    </main>
  );
}
