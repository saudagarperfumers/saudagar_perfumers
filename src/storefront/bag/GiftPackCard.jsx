import React from 'react';
import { useNavigate } from 'react-router';
import { paths } from '../../app/paths';
import { useBlock } from '../../cms/useSite';
import { useGiftPackOptions } from './useQuote';
import { hasPack } from './bagLines';
import { fillPackText, packFacts } from '../giftpack/packMath';
import FullImage from '../../components/FullImage.jsx';
import { GiftIcon } from './BagIcons.jsx';

/** "Try our Premium Gift Pack" in the bag. Hidden once a pack is in the bag, or when the pack is switched off. */
export default function GiftPackCard({ cart, onNavigate }) {
  const navigate = useNavigate();
  const block = useBlock('gift_pack');
  const { data: opts } = useGiftPackOptions(cart.length > 0 && !hasPack(cart));
  if (!opts?.enabled || opts.perfumes.length === 0 || cart.length === 0 || hasPack(cart)) return null;
  const heading = fillPackText(block?.bag_heading || 'Try our Premium Gift Pack', opts);
  const text = fillPackText(block?.bag_text || 'Your own selection of our perfumes, in one gift box.', opts);
  const button = fillPackText(block?.bag_button || 'Build your pack', opts);
  const go = () => {
    onNavigate?.();
    navigate(paths.giftPack);
  };
  return (
    <div className="rounded-[3px] border border-tk-gold-line dark:border-tk-gold/70 bg-[#FBF7EE] dark:bg-[#141210] overflow-hidden">
      <div className="flex">
        <button type="button" onClick={go} className="relative shrink-0 w-24 self-stretch min-h-[104px] overflow-hidden bg-[#EFE8DA] dark:bg-white/5 cursor-pointer" aria-label={button}>
          {block?.image ? <FullImage src={block.image} alt="" /> : <span className="absolute inset-0 flex items-center justify-center text-tk-accent-ink dark:text-tk-gold"><GiftIcon size={30} /></span>}
        </button>
        <div className="flex-1 min-w-0 p-3.5">
          <p className="text-[11.5px] font-semibold tracking-[0.12em] uppercase text-tk-accent-ink dark:text-tk-gold">Gift pack</p>
          <p className="mt-0.5 text-[14px] font-semibold text-tk-ink dark:text-white leading-snug">{heading}</p>
          <p className="text-[12.5px] text-[#555555] dark:text-white/70 mt-1 leading-relaxed">{text}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {packFacts(opts).map((f) => (
              <li key={f} className="px-2 py-0.5 rounded-[2px] border border-tk-gold-line/70 dark:border-tk-gold/50 text-[11.5px] text-tk-ink dark:text-white/85 bg-white/70 dark:bg-white/[0.04]">{f}</li>
            ))}
          </ul>
        </div>
      </div>
      <button
        type="button"
        onClick={go}
        className="w-full h-10 border-t border-tk-gold-line dark:border-tk-gold/70 text-tk-ink dark:text-tk-gold hover:bg-tk-ink hover:text-white dark:hover:bg-tk-gold dark:hover:text-tk-night text-[12.5px] font-semibold tracking-wide transition-colors cursor-pointer"
      >
        {button} →
      </button>
    </div>
  );
}
