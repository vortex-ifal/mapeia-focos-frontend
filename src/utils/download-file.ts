/**
 * Starts a browser download for an in-memory file.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  // Revoke asynchronously so the browser can start the download first.
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
}
