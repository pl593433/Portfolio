"use client";
import { useRef, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Maximize2, X } from "lucide-react";
const Scene = dynamic(() => import("./Scene"), { ssr: false });
import type { Panel } from "@/lib/layout";
export function Effects({
  flags,
  settings,
  preview,
}: {
  flags: Record<string, boolean>;
  settings: Record<string, Panel["motion"]>;
  preview: boolean;
}) {
  const key = JSON.stringify({ flags, settings });

  useEffect(() => {
    const { flags, settings } = JSON.parse(key) as {
      flags: Record<string, boolean>;
      settings: Record<string, Panel["motion"]>;
    };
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
    addEventListener("resize", update);
    let generation = 0;
    function motion() {
      const run = ++generation;
      cleanup();
      if (media.matches || flags.animations === false) return;
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
        ([{ gsap }, { ScrollTrigger }]) => {
          if (disposed || media.matches || run !== generation) return;
          gsap.registerPlugin(ScrollTrigger);
          const ctx = gsap.context(() => {
            if (flags["scroll animations"] !== false) {
              function reveal(el: HTMLElement, fx: Panel["motion"]) {
                if (fx?.type === "Off" || fx?.intensity === 0) return;
                if (!fx && el.getBoundingClientRect().top <= innerHeight)
                  return;
                const intensity = (fx?.intensity ?? 100) / 100;
                const distance = (fx?.distance ?? 34) * intensity;
                const targets =
                  fx && el.children.length > 1 ? Array.from(el.children) : el;
                gsap.from(targets, {
                  x: fx?.type === "Slide" ? -distance : 0,
                  y: fx?.type === "Slide" || fx?.type === "Fade" ? 0 : distance,
                  opacity: 1 - intensity,
                  duration: (fx?.duration ?? 720) / 1000,
                  delay: (fx?.delay ?? 0) / 1000,
                  stagger: (fx?.stagger ?? 42) / 1000,
                  ease: fx?.ease || "power3.out",
                  clearProps: "transform,opacity",
                  ...(preview && fx
                    ? {}
                    : {
                        scrollTrigger: {
                          trigger: el,
                          start: "top 96%",
                          once: true,
                        },
                      }),
                });
              }
              gsap.utils
                .toArray<HTMLElement>("[data-section]")
                .forEach((el) => {
                  const fx = settings[el.dataset.section!];
                  if (fx) reveal(el, fx);
                  else
                    el.querySelectorAll<HTMLElement>(".reveal").forEach(
                      (item) => reveal(item, undefined),
                    );
                });
            }
            if (
              flags.parallax !== false &&
              settings.Hero?.type !== "Off" &&
              document.querySelector(".hero")
            )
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
            if (
              flags["scroll animations"] !== false &&
              settings.Timeline?.type !== "Off" &&
              document.querySelector(".timeline")
            )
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
      removeEventListener("resize", update);
    };
  }, [key, preview]);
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
          if (
            e.pointerType !== "mouse" ||
            e.currentTarget.closest(
              "[data-still=true],[data-nohover=true],[data-noparallax=true],[data-fx=Off]",
            ) ||
            matchMedia("(prefers-reduced-motion: reduce)").matches
          )
            return;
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
  const [shaders, shader] = useState(true);
  const [active, set] = useState(false),
    [paused, pause] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const node = el.current!;
    let visible = false,
      supported: boolean | undefined;
    function check() {
      if (
        !visible ||
        document.hidden ||
        mq.matches ||
        node.closest("[data-still=true],[data-no3d=true],[data-fx=Off]")
      ) {
        set(false);
        return;
      }
      if (supported === undefined) {
        const gl = document.createElement("canvas").getContext("webgl2");
        supported = !!gl;
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      }
      set(supported);
      shader(!node.closest("[data-noshaders=true]"));
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      check();
    });
    io.observe(node);
    const observer = new MutationObserver(check);
    for (const parent of [
      node.closest(".site"),
      node.closest("[data-section]"),
    ])
      if (parent) observer.observe(parent, { attributes: true });

    mq.addEventListener("change", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      io.disconnect();
      observer.disconnect();
      mq.removeEventListener("change", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return (
    <div ref={el} className="visual">
      {sigma ? (
        <span aria-hidden>Σ</span>
      ) : (
        <img width="600" height="240" alt="" src="/wave.svg" />
      )}
      {active && !paused && <Scene sigma={sigma} shaders={shaders} />}
      {active && (
        <button className="pause" onClick={() => pause(!paused)}>
          {paused ? "Resume motion" : "Pause motion"}
        </button>
      )}
    </div>
  );
}
