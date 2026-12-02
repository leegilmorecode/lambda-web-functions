const internalKeys = ['pk', 'sk', 'gsi1pk', 'gsi1sk'] as const;

type InternalKey = (typeof internalKeys)[number];

/**
 * Removes the dynamodb keys from an item before it is returned to a client.
 */
export function stripInternalKeys<T extends object>(
  item: T,
): Omit<T, InternalKey> {
  const copy = { ...item } as Record<string, unknown>;
  for (const key of internalKeys) {
    delete copy[key];
  }
  return copy as Omit<T, InternalKey>;
}
