import { unstable_cache } from "next/cache";
import { statusRepository } from "@/lib/dal/repositories/cms/status.repository";
import { SEED_STATUS_DATA } from "@/lib/status/seed-status";
import type { SystemStatusDocument } from "@/types/status";

/**
 * Public cached system status data for /status and the portfolio footer badge.
 * Uses Next.js data cache with tag 'portfolio-status' and 24-hour Hobby-safe ISR.
 * Revalidated deterministically on admin status mutations.
 */
export const getStatusData = unstable_cache(
  async (): Promise<SystemStatusDocument> => {
    try {
      const result = await statusRepository.getStatusDocument();
      return result.data || SEED_STATUS_DATA;
    } catch {
      return SEED_STATUS_DATA;
    }
  },
  ["portfolio-status-cache-v1"],
  {
    tags: ["portfolio-status", "portfolio-cms"],
    revalidate: 86400,
  }
);
