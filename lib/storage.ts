// Public files in the Supabase Storage bucket the editor uploads to: picture sizes, videos, and posters.
const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio/`;

export function storageUrl(path: string) {
  return `${base}${path}`;
}
