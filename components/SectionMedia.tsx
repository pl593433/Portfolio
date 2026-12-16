"use client";
import { useEffect, useRef, useState } from "react";
import type { Clip } from "@/lib/layout";
export function SectionMedia({
  media: m,
  motion,
}: {
  media: Clip;
  motion: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [mobile, set] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(max-width: 760px)");
    const sync = () => set(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const src = (mobile && m.mobile) || m.src;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      el.loop = m.loop && motion && !mq.matches;
      if (!visible || document.hidden || mq.matches || !motion) el.pause();
      else if (m.autoplay && m.muted) void el.play().catch(() => {});
    };
    const io = new IntersectionObserver(([item]) => {
      visible = item.isIntersecting;
      sync();
    });
    io.observe(el);
    mq.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [src, m.autoplay, m.muted, motion, m.video, m.loop]);
  return (
    <figure className="sectionMedia">
      {m.video ? (
        <video
          key={src}
          ref={ref}
          src={src}
          aria-label={m.alt}
          controls
          playsInline
          preload="metadata"
          poster={m.poster}
          muted={m.muted}
        />
      ) : (
        <picture>
          {m.mobile && <source media="(max-width:760px)" srcSet={m.mobile} />}
          <img loading="lazy" src={m.src} alt={m.alt} />
        </picture>
      )}
      {m.caption && <figcaption>{m.caption}</figcaption>}
    </figure>
  );
}
