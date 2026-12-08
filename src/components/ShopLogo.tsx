"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";

export function ShopLogo({ src, dark }: { src: string; dark: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number; width: number; height: number }>();
  useLayoutEffect(() => {
    const logo = ref.current;
    const button = logo?.closest("button");
    const title = button?.querySelector(".location-title-text");
    const plus = button?.querySelector(".expand-icon");
    if (!logo || !button || !title || !plus) return;
    function measure() {
      if (!button || !title || !plus) return;
      const box = button.getBoundingClientRect();
      const heading = title.getBoundingClientRect();
      const right = plus.getBoundingClientRect().left - 12;
      let space = right - heading.right - 12;
      let center = heading.top + heading.height / 2;
      let edge = right;
      // Long names keep their full width; use the free area beside the address instead.
      if (space < 56) {
        const address = button.querySelector(".location-address");
        if (address) {
          const rect = address.getBoundingClientRect();
          edge = box.right - parseFloat(getComputedStyle(button).paddingRight);
          space = edge - rect.right - 12;
          center = rect.top + rect.height / 2;
        }
      }
      const width = Math.min(72, Math.max(0, space));
      const height = Math.min(48, width * .75);
      setPosition({ left: edge - box.left - width, top: Math.max(12, center - box.top - height / 2), width, height });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(button);
    observer.observe(title);
    return () => observer.disconnect();
  }, []);
  return <span ref={ref} className="location-logo" data-dark={dark} style={{ ...position, visibility: position && position.width >= 24 ? "visible" : "hidden" }}>
    <Image src={src} alt="" width={72} height={48} sizes="72px" />
  </span>;
}
