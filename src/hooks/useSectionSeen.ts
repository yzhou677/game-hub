import { RefObject, useEffect, useState } from "react";
import {
  SECTION_SEEN_MS,
  SECTION_SEEN_RATIO,
} from "../constants/sectionCopy";

const THRESHOLDS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

const isSectionVisible = (entry: IntersectionObserverEntry) => {
  if (!entry.isIntersecting) return false;
  if (entry.intersectionRatio >= SECTION_SEEN_RATIO) return true;

  // A tall section can fill the screen without 50% of itself being in view.
  const viewportHeight = window.innerHeight || 0;
  return entry.intersectionRect.height >= viewportHeight * SECTION_SEEN_RATIO;
};

const useSectionSeen = (ref: RefObject<Element>, active: boolean) => {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!active || seen) return;
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    let timer: number | undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (isSectionVisible(entry)) {
          if (timer == null) {
            timer = window.setTimeout(() => setSeen(true), SECTION_SEEN_MS);
          }
          return;
        }

        if (timer != null) {
          window.clearTimeout(timer);
          timer = undefined;
        }
      },
      { threshold: THRESHOLDS }
    );

    observer.observe(element);
    return () => {
      observer.disconnect();
      if (timer != null) window.clearTimeout(timer);
    };
  }, [active, ref, seen]);

  return { seen, markSeen: () => setSeen(true) };
};

export default useSectionSeen;
