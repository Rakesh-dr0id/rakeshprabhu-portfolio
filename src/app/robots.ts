import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

/** Crawlers may fetch the page either way: the page itself tells them whether to list it (see layout.tsx). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' } };
}
