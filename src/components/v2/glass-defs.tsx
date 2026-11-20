/**
 * Liquid Glass refraction (Chromium only; everything else keeps the frosted glass and the specular rim).
 * A displacement map bends what sits behind the glass near its edges, like the rim of a lens, with a
 * slight split of red and blue at the very edge. The map is a flat grey middle (no bend) with red and
 * green ramps at the borders that push pixels inward. `styra-lens` is for bars, sheets and controls;
 * `styra-lens-drop` is the stronger bend of a glass drop (the theme switch knob while you drag it).
 */
const map = (inset: number, blur: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="120" viewBox="0 0 400 120" preserveAspectRatio="none"><defs><linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="#000000"/></linearGradient><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#00ff00"/><stop offset="1" stop-color="#000000"/></linearGradient><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${blur}"/></filter></defs><rect width="400" height="120" fill="url(#r)"/><rect width="400" height="120" fill="url(#g)" style="mix-blend-mode:screen"/><rect x="${inset}" y="${inset}" width="${400 - inset * 2}" height="${120 - inset * 2}" rx="${60 - inset}" fill="#808080" filter="url(#b)"/></svg>`,
  )}`;

function Lens({ id, scale, inset, blur }: { id: string; scale: number; inset: number; blur: number }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feImage href={map(inset, blur)} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
      {/* Three passes, one per colour channel, with slightly different bend: a faint prism at the rim. */}
      <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" result="dR" />
      <feColorMatrix in="dR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={scale * 0.92} xChannelSelector="R" yChannelSelector="G" result="dG" />
      <feColorMatrix in="dG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={scale * 0.84} xChannelSelector="R" yChannelSelector="G" result="dB" />
      <feColorMatrix in="dB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
      <feBlend in="red" in2="green" mode="screen" result="rg" />
      <feBlend in="rg" in2="blue" mode="screen" />
    </filter>
  );
}

export function GlassDefs() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
      <defs>
        <Lens id="styra-lens" scale={-36} inset={14} blur={7} />
        <Lens id="styra-lens-drop" scale={-70} inset={6} blur={10} />
      </defs>
    </svg>
  );
}

/** Before first paint: mark Chromium so the CSS can opt into refraction (Safari and Firefox can't yet). */
export const lensGuard = `try{if(window.chrome&&CSS.supports('backdrop-filter','url(#a)'))document.documentElement.dataset.lens=''}catch(e){}`;
