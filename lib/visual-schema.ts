import { z } from "zod";
import { sections, tokens, switches, bounds, keyFor } from "./layout";
const label = z.string().trim().max(180),
  path = z.string().regex(/^\/media\/[a-f0-9]{32}$/);
const names = Object.entries(sections).flatMap(([p, list]) =>
  list.map((n) => keyFor(p, n)),
);
const toggle = z.record(
  z.string().refine((s) => switches.includes(s)),
  z.boolean(),
);
const motion = z.strictObject({
  type: z.enum(["Off", "Rise", "Fade", "Slide"]).optional(),
  ease: z.enum(["power3.out", "power1.out", "sine.inOut", "none"]).optional(),
  ...(Object.fromEntries(
    Object.entries(bounds).map(([key, [min, max]]) => [
      key,
      z.number().int().min(min).max(max).optional(),
    ]),
  ) as Record<keyof typeof bounds, z.ZodOptional<z.ZodNumber>>),
});
const media = z
  .strictObject({
    src: path,
    mobile: path.optional(),
    poster: path.optional(),
    video: z.boolean(),
    alt: label,
    caption: z.string().max(1000),
    autoplay: z.boolean(),
    muted: z.boolean(),
    loop: z.boolean(),
  })
  .refine((v) => !v.autoplay || v.muted, "Autoplay requires muted video.");
export const destination = z
  .string()
  .max(2048)
  .refine(
    (s) =>
      Object.hasOwn(sections, s) ||
      z.url({ protocol: /^https$/ }).safeParse(s).success,
    "Choose a page or an HTTPS address.",
  );
const panel = z.strictObject({
  hidden: z.boolean().optional(),
  motion: motion.optional(),
  media: media.optional(),
  title: label.optional(),
  text: z.string().max(3000).optional(),
  captions: z.array(z.string().max(1000)).max(6).optional(),
  links: z
    .array(z.strictObject({ label, href: destination }))
    .max(2)
    .optional(),
});
export const visualSchema = z
  .strictObject({
    orders: z.record(z.string(), z.array(label)).default({}),
    panels: z
      .record(
        z.string().refine((s) => names.includes(s)),
        panel,
      )
      .default({}),
    design: z
      .record(z.string(), label)
      .refine(
        (obj) =>
          Object.entries(obj).every(
            ([k, v]) =>
              Object.hasOwn(tokens, k) &&
              tokens[k as keyof typeof tokens].includes(v),
          ),
        "Choose a built-in design.",
      )
      .default({}),
    motion: toggle.default({}),
    footer: z
      .strictObject({
        brand: label.optional(),
        text: z.string().max(1000).optional(),
        button: label.optional(),
        href: destination.optional(),
        hidden: z.boolean().optional(),
      })
      .default({}),
  })
  .superRefine((v, ctx) => {
    for (const [page, order] of Object.entries(v.orders)) {
      const list = sections[page];
      if (
        !Object.hasOwn(sections, page) ||
        order.length !== list.length ||
        new Set(order).size !== list.length ||
        order.some((n) => !list.includes(n))
      )
        ctx.addIssue({
          code: "custom",
          message: "Use each valid section once.",
          path: ["orders", page],
        });
    }
    if (sections["/"].every((n) => v.panels[keyFor("/", n)]?.hidden))
      ctx.addIssue({
        code: "custom",
        message: "Keep at least one home section visible.",
      });
  })
  .prefault({});
