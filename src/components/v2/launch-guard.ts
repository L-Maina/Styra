// Plain module (not 'use client') so server layouts can inline the script.
export const LAUNCH_KEY = 'styra.v2.seen';
/**
 * Runs before first paint. The full reveal plays on a device's first visit only; returning visitors and
 * reduced motion go straight into the app. (`?launch=` always shows it, for review.)
 */
export const launchGuard = `try{var r=document.documentElement;r.dataset.v2='';var f=new URLSearchParams(location.search).get('launch');if(f){r.dataset.launchAt=f;r.style.setProperty('--at',parseFloat(f)+'s')}else if(localStorage.getItem('${LAUNCH_KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches)r.dataset.v2Launched='1'}catch(e){}`;
