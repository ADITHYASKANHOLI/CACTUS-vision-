import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const now = new Date();

  return [
    { url: `${base}/`, lastModified: now, priority: 1 },
    { url: `${base}/research`, lastModified: now, priority: 0.9 },
    { url: `${base}/models`, lastModified: now, priority: 0.9 },
    { url: `${base}/models/sprout`, lastModified: now, priority: 0.85 },
    { url: `${base}/models/argus`, lastModified: now, priority: 0.85 },
    { url: `${base}/open-source`, lastModified: now, priority: 0.8 },
    { url: `${base}/documentation`, lastModified: now, priority: 0.85 },
    { url: `${base}/join-us`, lastModified: now, priority: 0.8 },
  ];
}
