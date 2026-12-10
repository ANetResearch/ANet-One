import { useLayoutEffect, useRef, useState, type RefObject } from "react";

/**
 * 容器宽度（像素）。图按真实像素排版而不是整体缩放 viewBox：窄侧板里文字保持原字号。
 * 首帧与无 ResizeObserver 的环境（服务端渲染、测试）用 `fallback`。
 */
export function useMeasuredWidth<T extends HTMLElement>(
  fallback: number,
): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(fallback);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = (next: number) => {
      // 取整避免亚像素抖动触发无意义的重排。
      const rounded = Math.round(next);
      if (rounded > 0) setWidth((current) => (current === rounded ? current : rounded));
    };
    measure(element.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) measure(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}
