import { FileCacheStorage, MemoryCacheStorage } from "./storages";
import { BaseCache } from "../base";
import { CacheUseSettings } from "@/interfaces";
import { AdaptiveSerializedCache } from "@/types";
import { CACHE_DIRECTORY, CACHE_FILE_SUFFIX } from "@/constants";

export class AdaptiveCache extends BaseCache {
  private revalidating = new Set<string>();

  public constructor(section?: string) {
    const storage = section
      ? new FileCacheStorage(
          `${CACHE_DIRECTORY}/${section}${CACHE_FILE_SUFFIX}`,
        )
      : new MemoryCacheStorage();

    super(storage);
  }

  public override async use<Value>(
    key: string,
    fallback: () => Promise<Value>,
    settings?: Partial<CacheUseSettings>,
  ): Promise<Value> {
    const cached = await this.get<AdaptiveSerializedCache<Value>>(key);
    const now = Date.now();

    if (!cached || cached.value === undefined) {
      const payload = await super.use(
        key,
        async () => {
          const data = await fallback();
          return this.createPayload(data, 0, 0);
        },
        settings,
      );

      return (payload as unknown as AdaptiveSerializedCache<Value>).value;
    }

    cached.hits += 1;
    const interval = this.getRevalidationInterval(cached.hits);
    cached.nextRevalidationAt = cached.lastRevalidatedAt + interval;

    this.set(key, cached).catch(console.error);
    if (now >= cached.nextRevalidationAt && !this.revalidating.has(key)) {
      this.revalidateInBackground(key, cached, fallback);
    }

    return cached.value;
  }

  private getRevalidationInterval(hits: number): number {
    if (hits > 50) return 1000 * 60 * 5; // 5 минут
    if (hits > 10) return 1000 * 60 * 30; // 30 минут
    return 1000 * 60 * 60; // 1 час
  }

  private async revalidateInBackground<Value>(
    key: string,
    cached: AdaptiveSerializedCache<Value>,
    fallback: () => Promise<Value>,
  ) {
    this.revalidating.add(key);
    console.log(
      `[AdaptiveCache] Фоновая ревалидация: ${key} (hits: ${cached.hits})`,
    );

    try {
      const freshData = await fallback();
      const payload = this.createPayload(freshData, cached.hits, 0);
      await this.set(key, payload);
      console.log(`[AdaptiveCache] Успешно обновлено: ${key}`);
    } catch (error) {
      console.error(`[AdaptiveCache] Ошибка ревалидации ${key}:`, error);

      const failed = cached.failedRevalidations + 1;
      const backoff = Math.min(1000 * 60 * 30, 1000 * 60 * failed * failed);

      cached.failedRevalidations = failed;
      cached.lastRevalidatedAt = Date.now();
      cached.nextRevalidationAt = Date.now() + backoff;

      await this.set(key, cached);
    } finally {
      this.revalidating.delete(key);
    }
  }

  private createPayload<Value>(
    value: Value,
    hits: number,
    failed: number,
  ): AdaptiveSerializedCache<Value> {
    const now = Date.now();
    const interval = this.getRevalidationInterval(hits);

    return {
      value,
      createdAt: now,
      lastRevalidatedAt: now,
      hits,
      failedRevalidations: failed,
      nextRevalidationAt: now + interval,
    };
  }
}
