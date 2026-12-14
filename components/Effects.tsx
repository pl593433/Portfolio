"use client";
import { useRef, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Maximize2, X } from "lucide-react";
const Scene = dynamic(() => import("./Scene"), { ssr: false });
export function Effects() {
  useEffect(() => {
    const root = document.documentElement;
    const intro = document.querySelector(".hero");
    function finish() {
      root.dataset.entered = "true";
    }
    intro?.addEventListener("animationend", finish, { once: true });
    intro?.addEventListener("pointerdown", finish, { once: true });
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false,
      cleanup = () => {};
    function update() {
      root.style.setProperty(
        "--read",
        String(scrollY / Math.max(1, root.scrollHeight - innerHeight)),
      );
    }
    update();
    addEventListener("scroll", update, { passive: true });
    function motion() {
      cleanup();
      if (media.matches) return;
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
        ([{ gsap }, { ScrollTrigger }]) => {
          if (disposed || media.matches) return;
          gsap.registerPlugin(ScrollTrigger);
          const ctx = gsap.context(() => {
            gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => {
              if (el.getBoundingClientRect().top > innerHeight)
                gsap.from(el, {
                  y: 34,
                  opacity: 0,
                  duration: 0.72,
                  ease: "power3.out",
                  scrollTrigger: { trigger: el, start: "top 96%", once: true },
                });
            });
            if (document.querySelector(".hero"))
              gsap.to(".hero .depth", {
                yPercent: 6,
                ease: "none",
                scrollTrigger: {
                  trigger: ".hero",
                  start: "top top",
                  end: "bottom top",
                  scrub: true,
                },
              });
            if (document.querySelector(".timeline"))
              gsap.from(".track", {
                scaleY: 0,
                transformOrigin: "top",
                scrollTrigger: {
                  trigger: ".timeline",
                  start: "top 60%",
                  end: "bottom 70%",
                  scrub: true,
                },
              });
          });
          cleanup = () => ctx.revert();
        },
      );
    }
    motion();
    media.addEventListener("change", motion);
    return () => {
      disposed = true;
      intro?.removeEventListener("animationend", finish);
      intro?.removeEventListener("pointerdown", finish);
      cleanup();
      media.removeEventListener("change", motion);
      removeEventListener("scroll", update);
    };
  }, []);
  return <div className="progress" />;
}
export function Artwork() {
  const dialog = useRef<HTMLDialogElement>(null);
  const alt =
    "A white Sigma frames a faceless figure in a suit, a red lapel star and a wolf against the moon.";
  return (
    <div className="art">
      <button
        className="frame"
        aria-label="View full artwork"
        onClick={() => dialog.current?.showModal()}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const b = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty(
            "--x",
            ((e.clientX - b.left) / b.width - 0.5) * 15 + "px",
          );
          e.currentTarget.style.setProperty(
            "--y",
            ((e.clientY - b.top) / b.height - 0.5) * 12 + "px",
          );
        }}
      >
        <span className="depth">
          <img
            fetchPriority="high"
            src="/identity-928.webp"
            srcSet="/identity-640.webp 640w, /identity-928.webp 928w, /identity-1856.webp 1856w"
            sizes="(max-width:760px) 98vw, 50vw"
            alt={alt}
            width={928}
            height={935}
          />
        </span>
        <span className="corner tl" />
        <span className="corner tr" />
        <span className="corner bl" />
        <span className="corner br" />
        <span className="expand">
          <Maximize2 size={16} />
        </span>
      </button>
      <dialog className="viewer" aria-label="The Identity" ref={dialog}>
        <button
          aria-label="Close artwork"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <img
          width="3712"
          height="3740"
          loading="lazy"
          alt={alt}
          src="/identity-3712.webp"
        />
      </dialog>
    </div>
  );
}
export function Visual({ sigma = false }: { sigma?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const [active, set] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      supported: boolean | undefined;
    function check() {
      if (!visible || document.hidden || mq.matches) {
        set(false);
        return;
      }
      if (supported === undefined) {
        const gl = document.createElement("canvas").getContext("webgl2");
        supported = !!gl;
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      }
      set(supported);
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      check();
    });
    io.observe(el.current!);
    mq.addEventListener("change", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      io.disconnect();
      mq.removeEventListener("change", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return (
    <div ref={el} className="visual" aria-hidden="true">
      {sigma ? (
        <span>Σ</span>
      ) : (
        <img width="600" height="240" alt="" src="/wave.svg" />
      )}
      {active && <Scene sigma={sigma} />}
    </div>
  );
}
