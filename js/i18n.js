// Two languages: English, and Roman Urdu looked up by the English text.

import { ROMAN_URDU } from './translations.js';

let language = 'en';
const pageText = [];

export const currentLanguage = () => language;

/** Translates `text` and fills in {0}, {1} and so on. Unknown text stays as it is. */
export function t(text, ...values) {
  const known = language === 'ur' && Object.hasOwn(ROMAN_URDU, text);
  return String(known ? ROMAN_URDU[text] : text).replace(/\{(\d)\}/g, (_, i) => values[i]);
}

/** Remembers every fixed word in the page's HTML, so that it can be switched later. */
export function collectPageText(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.nodeValue.trim().replace(/\s+/g, ' ');
    if (Object.hasOwn(ROMAN_URDU, text)) pageText.push(() => (node.nodeValue = t(text)));
  }
  for (const name of ['aria-label', 'placeholder']) {
    for (const element of root.querySelectorAll(`[${name}]`)) {
      const text = element.getAttribute(name);
      if (Object.hasOwn(ROMAN_URDU, text)) {
        pageText.push(() => element.setAttribute(name, t(text)));
      }
    }
  }
}

export function setLanguage(next) {
  language = next === 'ur' ? 'ur' : 'en';
  document.documentElement.lang = language === 'ur' ? 'ur-Latn' : 'en';
  pageText.forEach((update) => update());
}
