/**
 * Car model files, compressed with gltf-transform (Meshopt geometry, WebP
 * textures). Kept free of three.js so the page can preload the right file
 * from the HTML, long before the 3D code has downloaded. Rename a file when
 * its contents change: /models is cached as immutable.
 */

/** 2048 px textures, 4.3 MB. */
export const CAR_MODEL_URL = "/models/jetour-dashing.glb";
/** Same model with 1024 px textures, 3.3 MB: faster to fetch, decode and upload. */
export const CAR_MODEL_PHONE_URL = "/models/jetour-dashing-mobile.glb";
/** Screens that get the lighter model. */
export const PHONE_MODEL_QUERY = "(max-width: 767px)";
export const WIDE_MODEL_QUERY = "(min-width: 768px)";

export function pickCarModelUrl() {
  return window.matchMedia(PHONE_MODEL_QUERY).matches ? CAR_MODEL_PHONE_URL : CAR_MODEL_URL;
}
