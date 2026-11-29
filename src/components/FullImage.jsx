import React, { useState } from 'react';

/**
 * A photo that fills its frame. When the photo's shape is close to the frame's (the styled bottle photos), it covers
 * the frame edge to edge. When it is much wider or taller (a landscape combo shot), it is shown whole over a soft,
 * blurred copy of itself, so the frame still looks full and nothing important is cropped off.
 * The frame is the nearest positioned parent; this fills it.
 */
export default function FullImage({ src, alt = '', eager = false, className = '', imgClassName = '', mode = 'auto' }) {
  // mode: 'auto' decides from the shapes; 'contain' always shows the whole photo (blurred copy behind).
  const [fit, setFit] = useState(mode === 'contain' ? 'contain' : 'cover');

  const onLoad = (e) => {
    if (mode !== 'auto') return;
    const img = e.currentTarget;
    const box = img.parentElement?.getBoundingClientRect();
    if (!img.naturalWidth || !img.naturalHeight || !box?.width || !box?.height) return;
    const photo = img.naturalWidth / img.naturalHeight;
    const frame = box.width / box.height;
    // Within about a third of the frame's shape: cover. Further off: show it whole.
    setFit(Math.abs(Math.log(photo / frame)) < Math.log(1.35) ? 'cover' : 'contain');
  };

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}>
      {fit === 'contain' && (
        <img src={src} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60" />
      )}
      <img
        src={src}
        alt={alt}
        onLoad={onLoad}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        className={`absolute inset-0 w-full h-full object-center ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${imgClassName}`}
      />
    </div>
  );
}
