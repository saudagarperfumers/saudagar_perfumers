import React from 'react';
import { CmsSections } from '../cms/SectionRenderer';
import { useBlock, usePageContent } from '../cms/useSite';
import PageLoader from './PageLoader';
import ServiceDown from './ServiceDown';
import { useSEO, organizationJsonLd } from '../lib/seo';

/** The home page is built entirely from its sections in Admin → Pages → Home. */
export default function BluorngHome() {
  const brand = useBlock('brand') || {};
  const { data: page, isPending, error } = usePageContent('home');
  useSEO({ title: page?.seo_title || null, description: page?.seo_description || null, image: page?.og_image || null, path: '/', jsonLd: organizationJsonLd(brand) });
  if (error && !page) return <ServiceDown />;
  return (
    <div className="w-full text-tk-ink dark:text-white">
      {/* Until the sections arrive: the dark loading screen, behind the header like the hero. */}
      {isPending ? <PageLoader dark /> : <CmsSections slug="home" />}
    </div>
  );
}
