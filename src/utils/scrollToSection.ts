export function scrollToHomeSection(
  sectionId: string,
  behavior: ScrollBehavior = 'smooth'
): boolean {
  if (sectionId === 'hero' || sectionId === 'camera-blueprint') {
    window.scrollTo({ top: 0, behavior });
    return true;
  }

  const directEl = document.getElementById(sectionId);
  if (directEl) {
    directEl.scrollIntoView({ behavior });
    return true;
  }

  // Backward-compatible aliases for legacy section links
  const aliasMap: Record<string, string> = {
    design: 'craft',
    disassembly: 'craft',
    skillset: 'projects',
    photography: 'projects',
  };

  const resolvedId = aliasMap[sectionId] ?? sectionId;
  const el = document.getElementById(resolvedId);
  if (el) {
    el.scrollIntoView({ behavior });
    return true;
  }

  return false;
}
