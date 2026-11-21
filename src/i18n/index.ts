import { EN_PATTERNS, EN_STRINGS } from './en';

/**
 * Lightweight UI translation.
 * The app is written in Arabic; in English mode every Arabic text node and
 * attribute (placeholder / title / aria-label / alt) is swapped for its
 * English version from the dictionary. Texts that are not in the dictionary
 * (e.g. medication names the user typed) are left untouched.
 */

export type AppLanguage = 'ar' | 'en';

const LANG_KEY = 'mediremind_language';
const ARABIC = /[؀-ۿ]/;
const TRANSLATED_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

export function getLanguage(): AppLanguage {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

/** Saves the language and reloads so the whole UI is rebuilt in it. */
export function setLanguage(lang: AppLanguage): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
  window.location.reload();
}

export const isEnglish = (): boolean => getLanguage() === 'en';

/** Locale for dates and times. */
export const uiLocale = (): string => (isEnglish() ? 'en-GB' : 'ar-EG');

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const compiledPatterns: Array<[RegExp, string]> = EN_PATTERNS.map(([ar, en]) => {
  const re = escapeRe(ar).replace(/\\\{(\d+)\\\}/g, '([\\s\\S]*?)');
  return [new RegExp(`^${re}$`), en];
});

function translateCore(text: string, depth = 0): string | null {
  const direct = EN_STRINGS[text];
  if (direct !== undefined) return direct;
  if (depth > 2) return null;
  for (const [re, en] of compiledPatterns) {
    const m = text.match(re);
    if (m) {
      return en.replace(/\{(\d+)\}/g, (_, i) => {
        const arg = m[Number(i) + 1] ?? '';
        return ARABIC.test(arg) ? translateText(arg, depth + 1) : arg;
      });
    }
  }
  return null;
}

/** Translates one text (keeps its surrounding whitespace). Returns it unchanged if unknown. */
export function translateText(text: string, depth = 0): string {
  if (!ARABIC.test(text)) return text;
  const lead = text.match(/^\s*/)?.[0] ?? '';
  const trail = text.match(/\s*$/)?.[0] ?? '';
  const core = text.replace(/\s+/g, ' ').trim();
  const out = translateCore(core, depth);
  return out === null ? text : lead + out + trail;
}

/** Translate a string used outside the page (notifications, files, clipboard). */
export function tr(text: string): string {
  return isEnglish() ? translateText(text) : text;
}

function translateNode(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const value = node.nodeValue;
    if (value && ARABIC.test(value)) {
      const next = translateText(value);
      if (next !== value) node.nodeValue = next;
    }
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element;
  if (el.closest('[data-no-translate]')) return;
  for (const attr of TRANSLATED_ATTRS) {
    const v = el.getAttribute(attr);
    if (v && ARABIC.test(v)) {
      const next = translateText(v);
      if (next !== v) el.setAttribute(attr, next);
    }
  }
  if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'TEXTAREA') return;
  el.childNodes.forEach(translateNode);
}

/** Sets document direction/language and, in English mode, keeps the DOM translated. */
export function initLanguage(): void {
  const lang = getLanguage();
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'en' ? 'ltr' : 'rtl';
  if (lang !== 'en') return;

  document.title = translateText(document.title);

  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      if (m.type === 'characterData') {
        const parent = m.target.parentElement;
        if (!parent?.closest('[data-no-translate]')) translateNode(m.target);
      } else if (m.type === 'attributes') {
        translateNode(m.target);
      } else {
        m.addedNodes.forEach(n => {
          const parent = n.parentElement;
          if (!parent?.closest('[data-no-translate]')) translateNode(n);
        });
      }
    }
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: TRANSLATED_ATTRS,
  });
  translateNode(document.body);
}
