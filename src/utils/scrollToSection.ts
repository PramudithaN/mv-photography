export function scrollToHomeSection(
  sectionId: string,
  behavior: ScrollBehavior = 'smooth'
): boolean {
  if (sectionId === 'camera-blueprint' || sectionId === 'design' || sectionId === 'photography') {
    const stage = document.getElementById('camera-blueprint');
    if (stage) {
      const scrollable = stage.offsetHeight - window.innerHeight;
      if (scrollable > 0) {
        const pct =
          sectionId === 'photography' ? 0.295 : sectionId === 'design' ? 0.48 : 0.925;
        window.scrollTo({ top: stage.offsetTop + scrollable * pct, behavior });
        return true;
      }
    }
  }

  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior });
    return true;
  }

  return false;
}
