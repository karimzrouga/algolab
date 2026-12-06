import type { MetadataRoute } from "next";
import { lessons } from "@/lib/scenarios/catalog";
import { SITE_URL } from "@/lib/site";

/**
 * Plan du site : généré à partir des leçons réellement publiées,
 * donc une nouvelle leçon apparaît automatiquement ici.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const pages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/lecons`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/reference`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  for (const lesson of lessons()) {
    pages.push({
      url: `${SITE_URL}/lecons/${lesson.id}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  return pages;
}
