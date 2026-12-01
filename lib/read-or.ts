/**
 * Waits for one CMS read and gives back `empty` if it fails, so a single failed read
 * leaves out its own part of the sitemap or llms.txt instead of failing the whole file.
 */
export async function readOr<T>(read: Promise<T>, empty: T): Promise<T> {
  try {
    return await read;
  } catch (error) {
    console.error(error);
    return empty;
  }
}
