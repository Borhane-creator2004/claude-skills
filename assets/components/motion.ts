/**
 * Motion tokens shared by every scroll scene.
 *
 * SCRUB: the catch-up (seconds) a GSAP scroll timeline takes to reach the
 * scroll position. Lenis already smooths the page itself, so this is a small
 * cushion, and it is the same everywhere: the page never changes weight
 * between one section and the next.
 */
export const SCRUB = 1;

/**
 * BEAT: the page's one tempo (seconds). Every entrance plays on it, so each
 * section arrives in the same order and rhythm: the mark, then the
 * headline, then the text, then the content, a beat or two apart.
 */
export const BEAT = 0.08;
