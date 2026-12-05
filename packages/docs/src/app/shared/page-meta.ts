import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

/** Where the site is published; link previews and canonical URLs need absolute URLs. */
export const SITE_URL =
  'https://push-based.github.io/lighthouse-soft-navigation';

/**
 * The absolute URL of a site path, in the form GitHub Pages serves it: every
 * prerendered page is a directory, so a path without a trailing slash redirects.
 */
export function siteUrl(path: string): string {
  const trimmed = path.replace(/^\/+|\/+$/g, '');
  return `${SITE_URL}/${trimmed ? `${trimmed}/` : ''}`;
}

/**
 * Sets the tags search engines and link previews (Open Graph, X) read for a
 * page. The site-wide ones (image, site name, card type) live in index.html.
 */
@Injectable({ providedIn: 'root' })
export class PageMeta {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  /** `path` is the page's site path, or null for a page that has no URL of its own. */
  set(page: { title: string; description?: string; path: string | null }) {
    this.title.setTitle(page.title);
    this.meta.updateTag({ property: 'og:title', content: page.title });
    this.meta.updateTag({ name: 'twitter:title', content: page.title });

    if (page.description) {
      this.meta.updateTag({ name: 'description', content: page.description });
      this.meta.updateTag({
        property: 'og:description',
        content: page.description,
      });
      this.meta.updateTag({
        name: 'twitter:description',
        content: page.description,
      });
    }

    let canonical = this.document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (page.path === null) {
      canonical?.remove();
      this.meta.removeTag('property="og:url"');
      return;
    }
    const url = siteUrl(page.path);
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.href = url;
    this.meta.updateTag({ property: 'og:url', content: url });
  }
}
