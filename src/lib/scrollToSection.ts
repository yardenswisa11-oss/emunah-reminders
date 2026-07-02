const getHeaderOffset = () => {
  const header = document.getElementById("root")?.querySelector("header");
  const headerHeight = header?.getBoundingClientRect().height ?? 120;
  return headerHeight + 12;
};

export const getSectionScrollTop = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return null;

  return Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - getHeaderOffset());
};

export const scrollToSection = (id: string, behavior: ScrollBehavior = "smooth") => {
  const top = getSectionScrollTop(id);
  if (top === null) return false;

  window.scrollTo({ top, behavior });
  return true;
};

export const scrollToSectionAfterLayoutSettles = (id: string, delays = [0, 350, 900]) => {
  delays.forEach((delay) => {
    window.setTimeout(() => scrollToSection(id), delay);
  });
};

export const updateHashWithoutNativeScroll = (id: string) => {
  const previousUrl = window.location.href;
  const nextHash = `#${id}`;

  if (window.location.hash !== nextHash) {
    window.history.pushState(null, "", nextHash);
  }

  window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL: previousUrl, newURL: window.location.href }));
};