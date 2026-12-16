import {visualSchema} from "./visual-schema";
import { statuses, engineering, researchFields } from "./catalog";
import { z } from "zod";
const journey = [
  [
    "First year",
    "I started a B.Tech and left during my first year. I now plan my own studies and decide what to build alongside them.",
  ],
  [
    "Independent study",
    "I’m learning Java and data structures. For each problem, I try to explain the simplest solution before looking for a faster one.",
  ],
  [
    "Building Sierra",
    "My personal AI assistant gives me a place to work through practical questions about context, memory and control.",
  ],
  [
    "Studying markets",
    "I’m learning how markets work and exploring the mathematics behind quantitative research.",
  ],
  [
    "Next up",
    "I plan to study full-stack development, then work toward system design and advanced software engineering.",
  ],
  [
    "Long term",
    "I want to understand how high-performance systems handle time-sensitive work, including high-frequency trading research.",
  ],
];
function optionalText<T extends Record<string, string>>(keys: T) {
  return Object.fromEntries(
    Object.keys(keys).map((k) => [k, z.string().trim().max(12000).optional()]),
  ) as { [K in keyof T]: z.ZodOptional<z.ZodString> };
}
function makeSchema(draft: boolean) {
  const str = z.string().trim().max(4000),
    required = draft ? str : str.min(1),
    url = draft
      ? str
      : z.union([
          z.literal(""),
          z.url({ protocol: /^https$/ }),
          z.string().regex(/^\/media\/[a-f0-9]{32}$/),
        ]);
  const date = draft ? str : z.union([z.literal(""), z.iso.date()]);
  const row = z.object({ title: required, description: required });
  const copy = z.object({
    role: required.default("Independent Developer & AI Builder"),
    aspiration: str.default("Aspiring Quantitative Trader"),
    workLink: required.default("Explore My Work"),
    journeyLink: required.default("My Journey"),
    focusTitle: required.default("Current focus"),
    curriculumTitle: required.default("My own curriculum"),
    researchTitle: required.default("Market studies"),
    researchSummary: str.default(
      "How much information disappears when we smooth a time series? Explore the effect of changing the window size on a single spike.",
    ),
    approach: required.default(journey[1][1]),
    values: required.default(
      "Independent thinking means checking my assumptions. If I can’t explain why a solution works, I have more to learn.",
    ),
    identityIntro: required.default(
      "I made this image through self-reflection. It’s the starting point for the design of this site.",
    ),
    identityDetail: str.default(
      "The white geometry sets the contrast. The small red star carries through to the details on each page.",
    ),
    visionIntro: required.default(
      "Building intelligence. Engineering my future.",
    ),
    researchIntro: required.default(
      "I’m studying how markets work and how mathematical choices shape the patterns we see.",
    ),
    contactIntro: required.default(
      "Have a question about Sierra, a research idea or something you’re building?",
    ),
    sierraTagline: required.default("Personal AI assistant"),
    privacy: required.default(
      "Keep personal memory local, request the minimum access needed and keep market data read-only.",
    ),
    limitations: required.default(
      "No public assistant or verified demo is available. Planned capabilities may change.",
    ),
  });
  const pageContent = z.object({
    copy: copy.prefault({}),
    headings: z.record(z.string(), required).default({}),
    journey: z
      .array(row)
      .default(journey.map(([title, description]) => ({ title, description }))),
    skills: z.array(row).nullable().default(null),
    goals: z.array(row).nullable().default(null),
    flows: z
      .array(
        z.object({
          name: required,
          input: required,
          review: required,
          result: required,
        }),
      )
      .min(1)
      .default(
        [
          ["System", "Request", "Context check", "Response"],
          ["Memory", "Candidate fact", "User review", "Editable record"],
          [
            "Automation",
            "Proposed action",
            "Permission check",
            "Approved task",
          ],
          ["Research", "Read-only data", "Analysis", "Research note"],
        ].map(([name, input, review, result]) => ({
          name,
          input,
          review,
          result,
        })),
      ),
  });
  return z
    .object({
      ...pageContent.shape,
      visual:visualSchema,
      labels: z.record(z.string(), required.max(32)).default({}),
      descriptions: z.record(z.string(), required.max(320)).default({}),
      connections: z
        .array(
          z.object({
            title: required,
            href: draft ? str : z.url({ protocol: /^https$/ }),
          }),
        )
        .default([]),
      profile: z.object({
        name: required,
        intro: required,
        bio: required,
        philosophy: required,
        vision: required,
        symbols: z.record(required, required),
        email: draft ? str : z.union([z.email(), z.literal("")]),
        github: url,
        linkedin: url,
        resume: url,
      }),
      settings: z.object({
        title: required,
        description: required,
        contactOpen: z.boolean(),
      }),
      projects: z.array(
        z.object({
          flagship: z.boolean().optional(),
          slug: (draft ? str : z.string().regex(/^[a-z0-9-]*$/)).optional(),
          ...optionalText(engineering),
          gallery: z.array(url).optional(),
          name: required,
          category: required,
          status: required,
          description: required,
          stack: str,
          challenge: str,
          history: str,
          image: url,
          repo: url,
          demo: url,
        }),
      ),
      sierra: z.object({
        stack: str,
        screenshot: url,
        video: url,
        features: z.array(
          z.object({
            name: required,
            area: str.optional(),
            evidence: str.optional(),
            status: z.enum(statuses),
            detail: required,
          }),
        ),
        changelog: z.array(z.object({ date, entry: required })),
      }),
      learning: z.array(
        z.object({
          topic: required,
          exercises: str.optional(),
          association: str.optional(),
          concepts: str.optional(),
          category: required,
          status: required,
          next: str,
          notes: str,
          solved: z.number().int().nonnegative().nullable(),
          log: z.array(
            z.object({ date, entry: required, completed: z.boolean() }),
          ),
        }),
      ),
      articles: z
        .array(
          z.object({
            ...optionalText(researchFields),
            figure: url.optional(),
            kind: str.optional(),
            slug: draft ? str : z.string().regex(/^[a-z0-9-]+$/),
            title: required,
            category: required,
            tags: z.array(required),
            research: z.boolean(),
            published: z.boolean(),
            date,
            updated: date,
            body: z
              .string()
              .min(draft ? 0 : 1)
              .max(100000),
            sources: z.array(url),
            limitations: str,
            data: z.enum([
              "None",
              "Historical",
              "Synthetic",
              "Simulated",
              "Educational",
              "Live",
            ]),
          }),
        )
        .refine(
          (a) =>
            draft ||
            (new Set(a.map((t) => t.slug)).size === a.length &&
              a.every((t) => !t.published || (t.date && t.body.trim()))),
          "Use unique slugs and provide a date and body for published articles.",
        ),
    })
    .strict()
    .superRefine((data, ctx) => {
      if (draft) return;
      const slugs = data.projects.map((p) => p.slug).filter(Boolean);
      if (new Set(slugs).size !== slugs.length)
        ctx.addIssue({
          code: "custom",
          path: ["projects"],
          message: "Use a different URL slug for each case study.",
        });
      data.sierra.features.forEach((f, i) => {
        if (f.status === "Verified" && !f.evidence)
          ctx.addIssue({
            code: "custom",
            path: ["sierra", "features", i, "evidence"],
            message:
              "Provide verification evidence or choose a different status.",
          });
      });
    });
}
export const schema = makeSchema(false),
  draftSchema = makeSchema(true);
export type Content = z.infer<typeof schema>;
export type Article = Content["articles"][number];
export const seed: Content = schema.parse({
  profile: {
    name: "Vedant",
    intro:
      "Exploring software engineering, artificial intelligence, and financial markets through independent learning and practical development.",
    bio: "I left B.Tech during my first year and chose to continue learning independently. Right now my time is split between Java, algorithms, building Sierra and studying financial markets.",
    philosophy: "Think independently. Build intelligently.",
    vision:
      "I want to build software that gives people more control over their work. Over time, I hope to bring together AI, quantitative research and high-performance engineering in a business of my own.",
    symbols: {
      Sigma:
        "The white outline frames the composition and doubles as my site mark.",
      Wolf: "The silhouette faces upward against the moon.",
      Moon: "The texture of the moon brings light into the lower half.",
      Figure: "The suit and tie are visible. The face stays in shadow.",
      Star: "The red star on the lapel is the only colour in the piece.",
    },
    email: "",
    github: "",
    linkedin: "",
    resume: "",
  },
  settings: {
    title: "Vedant — Independent Developer & AI Builder",
    description:
      "Vedant’s projects, independent learning notes and quantitative research interests.",
    contactOpen: true,
  },
  projects: [
    {
      name: "Sierra",
      category: "Artificial intelligence",
      status: "Active development",
      description:
        "I’m building a personal AI assistant. One question guides the work. What should an assistant remember, and when should it ask first?",
      stack: "",
      challenge:
        "Keeping useful context across tasks while giving the user control over what persists.",
      history: "Currently in development. No public release yet.",
      image: "",
      repo: "",
      demo: "",
    },
  ],
  sierra: {
    stack: "",
    screenshot: "",
    video: "",
    features: [
      ["Voice", "Explore a spoken interface that leaves room for pauses."],
      ["Memory", "Let users inspect, correct and forget saved context."],
      ["Automation", "Preview macOS actions and ask before making changes."],
      [
        "Market research",
        "Organise read-only research without access to a broker.",
      ],
      [
        "Development assistance",
        "Explore how to keep parallel coding tasks separate.",
      ],
    ].map(([name, detail]) => ({ name, status: "Planned", detail })),
    changelog: [],
  },
  learning: [
    ["Java", "Programming", "Learning", "Practice with collections"],
    [
      "Data structures & algorithms",
      "Programming",
      "Learning",
      "Compare search algorithms",
    ],
    [
      "Problem-solving",
      "Programming",
      "Learning",
      "Explain time and space costs",
    ],
    [
      "Sierra · AI development",
      "AI",
      "Active development",
      "Explore context boundaries",
    ],
    ["Automation", "AI", "Exploring", "Map permission needs"],
    ["Trading & financial markets", "Markets", "Learning", "Study order flow"],
    [
      "Quantitative finance",
      "Markets",
      "Exploring",
      "Review probability and statistics",
    ],
    [
      "Full-stack web development",
      "Engineering",
      "Upcoming",
      "Study client and server interactions",
    ],
    [
      "Systems engineering",
      "Engineering",
      "Future",
      "Explore performance measurement",
    ],
  ].map(([topic, category, status, next]) => ({
    topic,
    category,
    status,
    next,
    notes: "",
    solved: null,
    log: [],
  })),
  articles: [
    {
      slug: "binary-search",
      title: "Why binary search needs sorted input",
      category: "Java",
      tags: ["Algorithms", "Data structures"],
      research: false,
      published: true,
      date: "2026-12-14",
      updated: "",
      body: `## The decision
Look for 7 in [2, 4, 6, 7, 9]. The middle value is 6. In a sorted array every value to its left is at most 6. That single comparison rules out three positions.

## In Java
Keep both endpoints inside the interval until the next comparison rules one out.

~~~java
int find(int[] a, int key) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == key) return mid;
        if (a[mid] < key) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
~~~

## A counterexample
Move 7 to the front of [7, 2, 6, 4, 9]. The same comparison now throws away the answer. The running time is still $O(\\log n)$, but the result is wrong.`,
      sources: [],
      limitations: "",
      data: "None",
    },
    {
      slug: "moving-average",
      title: "How much does a moving average hide?",
      category: "Statistics",
      tags: ["Volatility", "Strategy research"],
      research: true,
      published: true,
      date: "2026-12-14",
      updated: "",
      data: "Simulated",
      body: `## A question about smoothing
If a series jumps for one observation and immediately returns to its baseline, how long does the jump remain visible in the average?

## A simple test
For a window of $n$ observations, the trailing mean is

$$
M_t=\\frac{1}{n}\\sum_{i=0}^{n-1}x_{t-i}
$$

A single jump of 10 above a constant baseline adds 2 to a five-point average for five observations. A ten-point average shows half the change for twice as long.

## Try the chart
Change the window and watch the response to the spike. A smoother line can make an abrupt change look gradual.`,
      sources: [],
      limitations:
        "Synthetic values only. This example measures smoothing and says nothing about future returns.",
    },
  ],
});
