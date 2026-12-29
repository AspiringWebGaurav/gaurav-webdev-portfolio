import { BaseRepository } from "../base.repository";
import { firestoreDataSource } from "@/lib/dal/datasource/firestore";
import type { SystemStatusDocument } from "@/types/status";
import type { RepositoryResult } from "../types";
import {
  SEED_STATUS_DATA,
  deriveGroupStatus,
  mergeStatusIncidents,
} from "@/lib/status/seed-status";

export class StatusRepository extends BaseRepository {
  private collectionName = "portfolio_services";
  private docId = "status_main";
  private cachedStatus: { data: SystemStatusDocument; expiresAt: number } | null = null;
  private readonly CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute in-process memory cache

  constructor() {
    super("StatusRepository");
  }

  public async getStatusDocument(): Promise<RepositoryResult<SystemStatusDocument>> {
    if (this.cachedStatus && Date.now() < this.cachedStatus.expiresAt) {
      return {
        success: true,
        data: this.cachedStatus.data,
        timestamp: new Date().toISOString(),
      };
    }

    const result = await this.executeQuery("getStatusDocument", async () => {
      const doc = await firestoreDataSource.getDocument<SystemStatusDocument>(
        this.collectionName,
        this.docId
      );
      if (!doc || !Array.isArray(doc.groups) || doc.groups.length === 0) {
        return SEED_STATUS_DATA;
      }
      return {
        ...SEED_STATUS_DATA,
        ...doc,
        id: "status_main" as const,
        groups: doc.groups.map((g) => ({
          ...g,
          status: deriveGroupStatus(g.components || []),
        })),
        incidents: mergeStatusIncidents(doc.incidents),
      };
    });

    if (result.success && result.data) {
      this.cachedStatus = {
        data: result.data,
        expiresAt: Date.now() + this.CACHE_TTL_MS,
      };
    }

    return result;
  }

  public async updateStatusDocument(
    data: Partial<Omit<SystemStatusDocument, "id">> & { expectedVersion?: number }
  ): Promise<RepositoryResult<SystemStatusDocument>> {
    this.cachedStatus = null;
    return this.executeMutation("updateStatusDocument", async () => {
      const current = (await this.getStatusDocument()).data || SEED_STATUS_DATA;
      if (
        data.expectedVersion !== undefined &&
        current.version !== undefined &&
        data.expectedVersion !== current.version
      ) {
        throw new Error(
          `Concurrency Conflict: System status is at version ${current.version}, expected ${data.expectedVersion}`
        );
      }

      const fields = { ...data };
      delete fields.expectedVersion;

      const nextGroups = (fields.groups ?? current.groups).map((g) => ({
        ...g,
        status: deriveGroupStatus(g.components),
      }));

      const updated: SystemStatusDocument = {
        ...current,
        ...fields,
        id: "status_main",
        groups: nextGroups,
        incidents: fields.incidents ?? current.incidents,
        updatedAt: new Date().toISOString(),
        version: (current.version || 1) + 1,
      };

      await firestoreDataSource.setDocument(this.collectionName, this.docId, updated, true);
      this.cachedStatus = {
        data: updated,
        expiresAt: Date.now() + this.CACHE_TTL_MS,
      };
      return updated;
    });
  }
}

export const statusRepository = new StatusRepository();
