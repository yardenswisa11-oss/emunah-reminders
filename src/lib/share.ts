export const shareToWhatsApp = (text: string, url?: string) => {
  const full = url ? `${text}\n\n${url}` : text;
  const wa = `https://wa.me/?text=${encodeURIComponent(full)}`;
  window.open(wa, "_blank", "noopener,noreferrer");
};

export const shareNative = async (text: string, title?: string, url?: string) => {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return true;
    } catch {
      return false;
    }
  }
  shareToWhatsApp(text, url);
  return true;
};
