const getHeaderOffset = () => {
  const header = document.querySelector("header");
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
  const previousHash = window.location.hash;
  const nextHash = `#${id}`;

  if (previousHash !== nextHash) {
    window.history.pushState(null, "", nextHash);
    window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL: previousHash, newURL: nextHash }));
  }
};