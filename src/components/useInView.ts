import { useEffect, useRef, useState } from "react";

/** true cât timp elementul e pe ecran (sau a fost, cu `once`). */
export function useInView<T extends Element>(options: { rootMargin?: string; threshold?: number; once?: boolean } = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const { rootMargin = "0px", threshold = 0, once = false } = options;
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && once) observer.disconnect();
    }, { rootMargin, threshold });
    observer.observe(element);
    return () => observer.disconnect();
  }, [rootMargin, threshold, once]);
  return [ref, inView] as const;
}
