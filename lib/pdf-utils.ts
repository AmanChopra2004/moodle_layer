/**
 * Converts common PDF share URLs into directly embeddable PDF URLs.
 *
 * Supported formats:
 * - Google Drive share links: https://drive.google.com/file/d/FILE_ID/view...
 * - Google Drive open links:  https://drive.google.com/open?id=FILE_ID
 * - Moodle pluginfile URLs:   passed through as-is (already direct)
 * - Direct PDF URLs:          passed through as-is
 */

/**
 * Extract a Google Drive file ID from various URL formats.
 * Returns null if the URL is not a recognized Google Drive link.
 */
function extractGoogleDriveFileId(url: string): string | null {
  // Format: /file/d/FILE_ID/...
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];

  // Format: /open?id=FILE_ID
  const openMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (openMatch) return openMatch[1];

  return null;
}

/**
 * Convert a Google Drive file ID into a direct-download URL
 * that can be used as a PDF source.
 */
function googleDriveDirectUrl(fileId: string): string {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

/**
 * Check if a URL is a Google Drive link.
 */
export function isGoogleDriveUrl(url: string): boolean {
  return url.includes("drive.google.com");
}

/**
 * Check if a URL looks like a Moodle pluginfile URL.
 */
export function isMoodleUrl(url: string): boolean {
  return url.includes("/pluginfile.php/");
}

/**
 * Normalize a PDF URL into a directly embeddable format.
 * - Converts Google Drive share links to direct download URLs.
 * - Passes Moodle and other direct URLs through unchanged.
 */
export function normalizePdfUrl(url: string): string {
  const trimmed = url.trim();

  const driveFileId = extractGoogleDriveFileId(trimmed);
  if (driveFileId) {
    return googleDriveDirectUrl(driveFileId);
  }

  // Moodle pluginfile URLs and other direct links are used as-is.
  return trimmed;
}
