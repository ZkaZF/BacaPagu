export interface CopyResult {
  ok: boolean;
  error?: string;
}

const DEFAULT_COPY_ERROR =
  "Gagal menyalin tautan otomatis. Silakan salin alamat langsung dari bilah browser.";

export async function copyTextToClipboard(text: string): Promise<CopyResult> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } catch {
      // Lanjut ke fallback textarea di bawah.
    }
  }

  if (
    typeof document !== "undefined" &&
    typeof document.execCommand === "function"
  ) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    try {
      textarea.focus();
      textarea.select();
      const copied = document.execCommand("copy");
      if (copied) {
        return { ok: true };
      }
    } catch {
      return { ok: false, error: DEFAULT_COPY_ERROR };
    } finally {
      document.body.removeChild(textarea);
    }
  }

  return { ok: false, error: DEFAULT_COPY_ERROR };
}
