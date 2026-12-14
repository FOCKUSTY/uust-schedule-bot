export type SerializedCache<T> = {
  value: T;
  expiresAt?: string;
};

export type AdaptiveSerializedCache<T> = {
  value: T;
  createdAt: number;
  lastRevalidatedAt: number;
  hits: number;
  failedRevalidations: number;
  nextRevalidationAt: number;
};
