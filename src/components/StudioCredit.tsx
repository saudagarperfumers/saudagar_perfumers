/** "Developed and maintained by AR Tech Studio", the last line of every footer. `onDark` is for panels that are dark in both themes. */
export default function StudioCredit({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  return (
    <p className={`font-sans normal-case tracking-normal text-[12.5px] leading-tight ${onDark ? 'text-white/65' : 'text-[#5F5F5F] dark:text-white/65'} ${className}`}>
      Developed and maintained by{' '}
      <a
        href="https://www.artechstudio.co.in/"
        target="_blank"
        rel="noopener"
        className={`inline-block whitespace-nowrap py-1 font-serif italic text-[20px] underline decoration-1 underline-offset-[5px] decoration-transparent hover:decoration-current focus-visible:decoration-current transition-colors ${onDark ? 'text-tk-gold' : 'text-tk-ink dark:text-tk-gold'}`}
      >
        AR Tech Studio
      </a>
    </p>
  );
}
