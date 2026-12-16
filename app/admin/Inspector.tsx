import { useState } from "react";
import {
  actions,
  bounds,
  captions,
  keyFor,
  presets,
  sections,
  switches,
  tokens,
  type Panel,
  type Clip,
  type VisualConfig,
} from "@/lib/layout";
import { pages } from "@/lib/navigation";
import {
  GripVertical,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
} from "lucide-react";
type Controls = {
  v: VisualConfig;
  page: string;
  name: string;
  set: (patch: Partial<VisualConfig>) => void;
};
export function Layers({
  page,
  name,
  v,
  set,
  pick,
}: Controls & { pick: (n: string) => void }) {
  const list = v.orders[page] || sections[page];
  const [hover, over] = useState("");
  function order(items: string[]) {
    set({ orders: { ...v.orders, [page]: items } });
  }
  function move(n: string, to: number) {
    if (!list.includes(n) || to < 0 || to >= list.length || list[to] === n)
      return;
    const arr = list.filter((a) => a !== n);
    arr.splice(to, 0, n);
    order(arr);
  }
  return (
    <div className="layers">
      <div className="mono">Sections</div>
      {list.map((n, i) => {
        const k = keyFor(page, n),
          item = v.panels[k] || {},
          hidden = !!item.hidden;
        return (
          <div
            className="layer"
            key={n}
            data-active={name === n}
            data-drop={hover === n}
            draggable={page !== "/contact"}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", n);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              if (page !== "/contact") {
                e.preventDefault();
                over(n);
              }
            }}
            onDragEnd={() => over("")}
            onDrop={(e) => {
              e.preventDefault();
              over("");
              if (page !== "/contact")
                move(e.dataTransfer.getData("text/plain"), i);
            }}
          >
            <button aria-label={"Edit section " + n} onClick={() => pick(n)}>
              {list.length > 1 && page !== "/contact" && (
                <GripVertical size={14} />
              )}
              <span>{n}</span>
            </button>
            <button
              aria-label={(hidden ? "Show " : "Hide ") + n}
              disabled={
                page === "/" &&
                !hidden &&
                list.filter((a) => !v.panels[keyFor(page, a)]?.hidden)
                  .length === 1
              }
              onClick={() =>
                set({
                  panels: { ...v.panels, [k]: { ...item, hidden: !hidden } },
                })
              }
            >
              {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            {list.length > 1 && page !== "/contact" && (
              <>
                <button
                  disabled={!i}
                  aria-label={"Move " + n + " up"}
                  onClick={() => move(n, i - 1)}
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  disabled={i === list.length - 1}
                  aria-label={"Move " + n + " down"}
                  onClick={() => move(n, i + 1)}
                >
                  <ChevronDown size={16} />
                </button>
              </>
            )}
          </div>
        );
      })}
      {list.length > 1 && page !== "/contact" && (
        <button
          onClick={() => {
            if (confirm("Restore the original section order for this page?"))
              order(sections[page]);
          }}
        >
          Restore original order
        </button>
      )}
    </div>
  );
}
function Target({
  value,
  change,
}: {
  value: string;
  change: (url: string) => void;
}) {
  const external = !Object.hasOwn(pages, value);
  return (
    <>
      <label>
        Destination
        <select
          value={external ? "web" : value}
          onChange={(e) =>
            change(e.target.value === "web" ? "https://" : e.target.value)
          }
        >
          {Object.entries(pages).map(([url, label]) => (
            <option key={url} value={url}>
              {label}
            </option>
          ))}
          <option value="web">External HTTPS</option>
        </select>
      </label>
      {external && (
        <label>
          Website URL
          <input
            type="url"
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      )}
    </>
  );
}
export function Inspector({
  page,
  name,
  v,
  set,
  files,
  videos,
}: Controls & { files: string[]; videos: string[] }) {
  const k = keyFor(page, name),
    item = v.panels[k] || {},
    fx = item.motion || {},
    media = item.media,
    foot = v.footer;
  const change = (patch: Panel) =>
    set({ panels: { ...v.panels, [k]: { ...item, ...patch } } });
  const animation = (patch: Panel["motion"]) =>
    change({ motion: { ...fx, ...patch } });
  const clip = (patch: Partial<Clip>) =>
    media && change({ media: { ...media, ...patch } });
  function picker(title: string, key: "src" | "mobile" | "poster") {
    const filtered = files.filter(
      (f) =>
        key === "src" ||
        (key === "poster"
          ? !videos.includes(f)
          : videos.includes(f) === media?.video),
    );
    return (
      <label>
        {title}
        <select
          value={media?.[key] || ""}
          onChange={(e) => {
            const path = e.target.value;
            if (key !== "src") return clip({ [key]: path || undefined });
            if (!path) {
              if (confirm("Detach this media from the section?"))
                change({ media: undefined });
              return;
            }
            if (media && !confirm("Replace the current section media?")) return;
            const video = videos.includes(path);
            change({
              media:
                media && video === media.video
                  ? { ...media, src: path }
                  : {
                      src: path,
                      video,
                      alt: "",
                      caption: media?.caption || "",
                      muted: true,
                      autoplay: false,
                      loop: false,
                    },
            });
          }}
        >
          <option value="">None</option>
          {filtered.map((f) => (
            <option key={f} value={f}>
              {videos.includes(f) ? "Video" : "Image"} · {f.slice(-8)}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="inspector">
      <div className="mono">
        {item.hidden ? "Hidden" : "Selected"} · {name}
      </div>
      <details>
        <summary>Section content</summary>
        <label>
          Additional heading
          <input
            maxLength={180}
            value={item.title || ""}
            onChange={(e) => change({ title: e.target.value })}
          />
        </label>
        <label>
          Additional paragraph
          <textarea
            value={item.text || ""}
            maxLength={3000}
            onChange={(e) => change({ text: e.target.value })}
          />
        </label>
        {captions[name]?.map((text, i) => (
          <label key={i}>
            {text}
            <input
              value={item.captions?.[i] || ""}
              placeholder={text}
              maxLength={1000}
              onChange={(e) =>
                change({
                  captions: captions[name].map((_, j) =>
                    i === j ? e.target.value : item.captions?.[j] || "",
                  ),
                })
              }
            />
          </label>
        ))}
        {actions[name]?.map(([text, url], i) => {
          const link = item.links?.[i] || { label: "", href: url };
          const edit = (partial: Partial<typeof link>) =>
            change({
              links: actions[name].map(([, href], j) =>
                j === i
                  ? { ...link, ...partial }
                  : item.links?.[j] || { label: "", href },
              ),
            });
          return (
            <div key={i}>
              <label>
                Button {i + 1} label
                <input
                  value={link.label}
                  placeholder={text || "Use page text"}
                  maxLength={180}
                  onChange={(e) => edit({ label: e.target.value })}
                />
              </label>
              <Target value={link.href} change={(href) => edit({ href })} />
            </div>
          );
        })}
      </details>
      <details>
        <summary>Section media</summary>
        <a href="#assets">Upload and preview files ↓</a>
        {picker("Desktop media", "src")}
        {media && (
          <>
            {picker("Mobile override", "mobile")}
            <label>
              Alternative text
              <input
                aria-required="true"
                maxLength={180}
                value={media.alt}
                onChange={(e) => clip({ alt: e.target.value })}
              />
            </label>
            {!media.alt.trim() && (
              <p className="mediaHint">
                Describe the image or video before publishing.
              </p>
            )}
            <label>
              Media caption
              <textarea
                maxLength={1000}
                value={media.caption}
                onChange={(e) => clip({ caption: e.target.value })}
              />
            </label>
            {media.video && (
              <>
                {picker("Video poster", "poster")}
                {(["autoplay", "muted", "loop"] as const).map((key) => (
                  <label key={key}>
                    <input
                      type="checkbox"
                      checked={media[key]}
                      disabled={key === "muted" && media.autoplay}
                      onChange={(e) =>
                        clip({
                          [key]: e.target.checked,
                          ...(key === "autoplay" && e.target.checked
                            ? { muted: true }
                            : {}),
                        })
                      }
                    />
                    {key}
                  </label>
                ))}
              </>
            )}
          </>
        )}
      </details>
      <details>
        <summary>Section motion</summary>
        <div className="presets">
          {Object.entries(presets).map(([key, values]) => (
            <button key={key} onClick={() => change({ motion: { ...values } })}>
              {key}
            </button>
          ))}
          <button onClick={() => change({ motion: undefined })}>Default</button>
        </div>
        <label>
          Animation type
          <select
            value={fx.type || "Default"}
            onChange={(e) =>
              e.target.value === "Default"
                ? change({ motion: undefined })
                : animation({ type: e.target.value as typeof fx.type })
            }
          >
            {["Default", "Off", "Rise", "Slide", "Fade"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {Object.entries(bounds).map(([key, [min, max, initial, step]]) => {
          const value = fx[key as keyof typeof bounds] ?? initial;
          return (
            <label key={key}>
              {key === "speed" ? "Transition speed" : key} · {value}
              {key === "intensity" ? "%" : key === "distance" ? "px" : "ms"}
              <input
                aria-label={key}
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) => animation({ [key]: e.target.valueAsNumber })}
              />
            </label>
          );
        })}
        <label>
          Easing
          <select
            value={fx.ease || "power3.out"}
            onChange={(e) =>
              animation({ ease: e.target.value as typeof fx.ease })
            }
          >
            {["power3.out", "power1.out", "sine.inOut", "none"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </details>
      <details>
        <summary>Global motion</summary>
        {switches.map((key) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={v.motion[key] !== false}
              onChange={(e) =>
                set({ motion: { ...v.motion, [key]: e.target.checked } })
              }
            />
            {key}
          </label>
        ))}
        <p>Reduced motion takes priority.</p>
      </details>
      <details>
        <summary>Global design</summary>
        {Object.entries(tokens).map(([key, list]) => (
          <label key={key}>
            {key}
            <select
              value={v.design[key] || list[0]}
              onChange={(e) =>
                set({ design: { ...v.design, [key]: e.target.value } })
              }
            >
              {list.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        ))}
        <button
          onClick={() => {
            if (confirm("Restore the original design across all pages?"))
              set({ design: {} });
          }}
        >
          Restore default design
        </button>
      </details>
      <details>
        <summary>Site footer</summary>
        <label>
          <input
            type="checkbox"
            checked={!foot.hidden}
            onChange={() => set({ footer: { ...foot, hidden: !foot.hidden } })}
          />
          Show footer
        </label>
        {(["brand", "text", "button"] as const).map((key) => (
          <label key={key}>
            Footer {key}
            <input
              maxLength={key === "text" ? 1000 : 180}
              value={foot[key] || ""}
              onChange={(e) =>
                set({ footer: { ...foot, [key]: e.target.value } })
              }
            />
          </label>
        ))}
        <Target
          value={foot.href || "/contact"}
          change={(href) => set({ footer: { ...foot, href } })}
        />
      </details>
    </div>
  );
}
