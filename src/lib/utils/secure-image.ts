// The self-hosted directory uses its bundled placeholder for patient photos.
export function getSecureImageUrl(_storagePath: string | null | undefined): string {
  return "./assets/placeholder.svg";
}
