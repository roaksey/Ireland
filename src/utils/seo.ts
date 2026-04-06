// src/utils/seo.ts
type SeoInput = {
  title: string;
  description: string;
  siteName?: string;         // optional: for suffix and OG
  keywords?: string[];
};

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el =
    document.head.querySelector<HTMLMetaElement>(selector) ??
    document.createElement("meta");
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (!el.parentNode) document.head.appendChild(el);
}

export function setSEO({ title, description, siteName, keywords }: SeoInput) {
  const fullTitle = siteName ? `${title} | ${siteName}` : title;

  // <title>
  document.title = fullTitle;

  // <meta name="description">
  upsertMeta("meta[name='description']", { name: "description", content: description });

  // <meta name="keywords">
  if (keywords?.length) {
    upsertMeta("meta[name='keywords']", { name: "keywords", content: keywords.join(", ") });
  }

  // Open Graph (nice for link previews)
  upsertMeta("meta[property='og:title']", { property: "og:title", content: fullTitle });
  upsertMeta("meta[property='og:description']", { property: "og:description", content: description });
  upsertMeta("meta[property='og:type']", { property: "og:type", content: "website" });

  // Twitter Card
  upsertMeta("meta[name='twitter:card']", { name: "twitter:card", content: "summary" });
  upsertMeta("meta[name='twitter:title']", { name: "twitter:title", content: fullTitle });
  upsertMeta("meta[name='twitter:description']", { name: "twitter:description", content: description });
}

// Optional: a small React hook wrapper if you prefer
import { useEffect } from "react";
export function useSEO(input: SeoInput) {
  useEffect(() => {
    setSEO(input);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input.title, input.description, input.siteName, JSON.stringify(input.keywords)]);
}
