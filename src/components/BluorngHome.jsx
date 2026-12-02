import React from 'react';
import { CmsSections } from '../cms/SectionRenderer';
import { useBlock, usePageContent } from '../cms/useSite';
import { useSEO, organizationJsonLd } from '../lib/seo';

/** The home page is built entirely from its sections in Admin → Pages → Home. */
export default function BluorngHome() {
  const brand = useBlock('brand') || {};
  const { data: page } = usePageContent('home');
  useSEO({ title: page?.seo_title || null, description: page?.seo_description || null, image: page?.og_image || null, path: '/', jsonLd: organizationJsonLd(brand) });
  return (
    <div className="w-full text-tk-ink dark:text-white">
      {/* Until the sections arrive, hold the space of the hero so the page opens on it (not on the footer). */}
      {page ? <CmsSections slug="home" /> : <div aria-busy="true" className="w-full h-screen min-h-[100dvh] -mt-[60px] sm:-mt-[68px] bg-[#0A0A0C]" />}
    </div>
  );
}
