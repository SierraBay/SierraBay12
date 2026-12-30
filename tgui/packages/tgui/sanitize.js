/**
 * Uses DOMPurify to purify/sanitise HTML.
 */

import DOMPurify from 'dompurify';

import { resolveAsset } from './assets';

// Default values
const defTag = [
  'b',
  'br',
  'center',
  'code',
  'div',
  'font',
  'hr',
  'i',
  'li',
  'menu',
  'ol',
  'p',
  'pre',
  'span',
  'table',
  'td',
  'th',
  'tr',
  'u',
  'ul',
];
const pencodeTags = [
  ...defTag,
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'img',
  'small',
  'strong',
  'tbody',
  'thead',
];
export const SCAN_ALLOWED_TAGS = [
  ...defTag,
  'dd',
  'dl',
  'dt',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'small',
  'strong',
  'tbody',
  'thead',
];
// Background is here because it accepts image urls
const defAttr = ['class', 'style', 'background'];

const SAFE_ASSET_NAME = /^[A-Za-z0-9_.-]+\.(?:png|jpe?g|gif|webp|svg)$/i;
const SAFE_DATA_IMAGE =
  /^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i;

const resolvePencodeImgSrc = (rawSrc) => {
  const src = String(rawSrc ?? '').trim();
  if (!src) {
    return null;
  }
  if (SAFE_DATA_IMAGE.test(src) || /^https:\/\//i.test(src)) {
    return src;
  }
  if (SAFE_ASSET_NAME.test(src)) {
    const resolved = resolveAsset(src);
    if (resolved !== src) {
      return resolved;
    }
    const lower = src.toLowerCase();
    const resolvedLower = resolveAsset(lower);
    return resolvedLower !== lower ? resolvedLower : src;
  }
  return null;
};

/**
 * Feed it a string and it should spit out a sanitized version.
 *
 * @param {string} input
 * @param {array} tags
 * @param {array} forbidAttr
 */
export const sanitizeText = (input, tags = defTag, forbidAttr = defAttr) => {
  // This is VERY important to think first if you NEED
  // the tag you put in here.  We are pushing all this
  // though dangerouslySetInnerHTML and even though
  // the default DOMPurify kills javascript, it dosn't
  // kill href links or such
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: tags,
    FORBID_ATTR: forbidAttr,
  });
};

/**
 * Sanitizes pencode-rendered HTML while safely preserving logo/document <img> tags
 * and rewriting relative paper asset filenames through resolveAsset().
 *
 * @param {string} input
 * @param {array} tags
 * @param {array} forbidAttr
 */
export const sanitizePencodeHtml = (
  input,
  tags = pencodeTags,
  forbidAttr = defAttr,
) => {
  const allowedTags = tags.includes('img') ? tags : [...tags, 'img'];
  const fragment = DOMPurify.sanitize(String(input ?? ''), {
    ALLOWED_TAGS: allowedTags,
    FORBID_ATTR: forbidAttr,
    RETURN_DOM_FRAGMENT: true,
  });

  const images = fragment.querySelectorAll('img');
  for (const img of images) {
    const safeSrc = resolvePencodeImgSrc(img.getAttribute('src'));
    if (!safeSrc) {
      img.remove();
      continue;
    }
    img.setAttribute('src', safeSrc);
    img.removeAttribute('srcset');
    img.removeAttribute('usemap');
    img.removeAttribute('ismap');
  }

  const container = document.createElement('div');
  container.appendChild(fragment);
  return container.innerHTML;
};
