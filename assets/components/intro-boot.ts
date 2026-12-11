// Plain module (not "use client") so the root layout can inline it.
/**
 * Runs in <head> before paint. Reduced motion skips the intro entirely;
 * a repeat visit in the same session gets the short opening (the symbol
 * already whole, opening as soon as the page is ready).
 */
export const introBootScript = `try{var d=document.documentElement;if(matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.intro="done";d.dataset.introSkip="1"}else if(sessionStorage.getItem("outline-intro")){d.dataset.introShort="1"}}catch(e){}`;
