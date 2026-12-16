import type { Content } from "./content";
export const sections: Record<string, string[]> = {
  "/": [
    "Hero",
    "Flagship",
    "Projects",
    "Current focus",
    "Research",
    "Journey and vision",
    "Closing",
  ],
  "/about": ["Biography", "Approach", "Values", "Outlook", "Identity link"],
  "/identity": ["Artwork", "Symbolism", "Metallic Sigma"],
  "/projects": ["Project index"],
  "/skills": ["Skills", "Learning link"],
  "/journey": ["Timeline"],
  "/vision": ["Introduction", "Goals", "Sigma"],
  "/learning": ["Learning dashboard"],
  "/library": ["Article index"],
  "/research": ["Introduction", "Lab", "Notes", "Templates"],
  "/contact": ["Introduction", "Connections", "Form"],
  "/sierra": ["Overview", "Case study", "Roadmap", "Engineering log"],
};
export const tokens = {
  accent: ["Crimson", "Ruby", "Coral", "Ice"],
  typography: ["Original", "Grotesk", "Manrope"],
  headings: ["Original", "Compact", "Large"],
  spacing: ["Original", "Tight", "Generous"],
  width: ["Original", "Reading", "Wide"],
  buttons: ["Original", "Outline", "Accent"],
  radius: ["Original", "Square", "Soft", "Round"],
  background: ["Black", "Ink", "Charcoal"],
};
export const switches = [
  "animations",
  "page transitions",
  "scroll animations",
  "parallax",
  "3D effects",
  "hover effects",
  "shader effects",
];
export const bounds = {
  intensity: [0, 100, 100, 1],
  duration: [100, 1600, 720, 10],
  delay: [0, 600, 0, 10],
  speed: [50, 600, 250, 10],
  distance: [0, 70, 34, 1],
  stagger: [0, 150, 42, 1],
};
export const presets = {
  Off: { type: "Off" },
  Subtle: {
    type: "Fade",
    intensity: 50,
    duration: 450,
    distance: 12,
    stagger: 20,
    speed: 180,
  },
  Balanced: {
    type: "Rise",
    intensity: 100,
    duration: 720,
    distance: 34,
    stagger: 42,
    speed: 250,
  },
  Cinematic: {
    type: "Rise",
    intensity: 90,
    duration: 1100,
    distance: 52,
    stagger: 85,
    speed: 400,
  },
} as const;
export type VisualConfig = Content["visual"];
export type Panel = VisualConfig["panels"][string];
export type Clip = NonNullable<Panel["media"]>;
export const keyFor = (page: string, name: string) => page + "#" + name;
export const captions: Record<string, string[]> = {
  Hero: ["Scroll to explore", "The Identity"],
  Flagship: ["Featured project"],
  Projects: [
    "Selected projects",
    "Additional case studies will appear here as I publish them.",
  ],
  Research: ["Quantitative research", "Synthetic signal · five-point mean"],
  "Journey and vision": ["Learning journey", "Long-term vision"],
  "Metallic Sigma": ["Separate study · Metallic Sigma"],
  Approach: ["How I learn"],
  Values: ["What I value"],
  Outlook: ["Looking ahead"],
  Notes: ["Research notes"],
  Templates: [
    "Research templates",
    "Download a blank Markdown worksheet. Keep journal entries private and remove identifying account details.",
  ],
  Form: ["Send message", "Your details go to a private inbox so I can reply."],
  "Engineering log": [
    "Challenge",
    "Privacy goals",
    "Development timeline",
    "Limitations",
  ],
};
export const actions: Record<string, string[][]> = {
  Hero: [
    ["", "/projects"],
    ["", "/journey"],
  ],
  Flagship: [["", "/sierra"]],
  Projects: [["Project index", "/projects"]],
  "Current focus": [["Learning log", "/learning"]],
  Research: [["Visit the lab", "/research"]],
  "Journey and vision": [
    ["Follow my journey", "/journey"],
    ["Where I’m headed", "/vision"],
  ],
  "Identity link": [["The story of the artwork", "/identity"]],
  "Learning link": [["Open learning dashboard", "/learning"]],
};
