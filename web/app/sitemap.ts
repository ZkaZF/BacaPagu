import type { MetadataRoute } from "next";
import { getAgencies, getAllVendorIds, getMeta } from "@/lib/data";

export const dynamic = "force-static";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://bacapagu.my.id";

export default function sitemap(): MetadataRoute.Sitemap {
  const meta = getMeta();
  const parsedDate = new Date(meta.versi_data);
  const lastModified = Number.isNaN(parsedDate.getTime())
    ? undefined
    : parsedDate;

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified, priority: 1 },
    { url: `${SITE_URL}/graf`, lastModified, priority: 0.9 },
    { url: `${SITE_URL}/instansi`, lastModified, priority: 0.9 },
    { url: `${SITE_URL}/bandingkan`, lastModified, priority: 0.8 },
    { url: `${SITE_URL}/vendor`, lastModified, priority: 0.8 },
    { url: `${SITE_URL}/metodologi`, lastModified, priority: 0.8 },
    { url: `${SITE_URL}/permohonan`, lastModified, priority: 0.8 },
  ];

  const agencyRoutes: MetadataRoute.Sitemap = getAgencies().map((agency) => ({
    url: `${SITE_URL}/instansi/${encodeURIComponent(agency.id)}`,
    lastModified,
    priority: 0.7,
  }));

  const vendorRoutes: MetadataRoute.Sitemap = getAllVendorIds().map((id) => ({
    url: `${SITE_URL}/vendor/${encodeURIComponent(id)}`,
    lastModified,
    priority: 0.5,
  }));

  return [...staticRoutes, ...agencyRoutes, ...vendorRoutes];
}
