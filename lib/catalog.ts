// Suggestions for the editor, never evidence of progress or shipped capabilities.
export const areas = {
  "Personal assistant":
    "Voice interaction|Natural conversation|Context management|Personality system|Emotional and contextual awareness|Proactive assistance|Focus and quiet modes",
  "Memory and learning":
    "Persistent memory|Preference learning|User corrections|Project-specific knowledge|Version history|Memory management|Task learning|Verified recovery knowledge",
  "System automation":
    "macOS automation|Finder and file management|Browser interaction|Application control|Permission-based automation|Background tasks|Concurrent tasks",
  "Programming and development":
    "VS Code integration|Development bridge|Code analysis|Programming assistance|Project creation|Testing and debugging|Skill engine|Framework support",
  "Trading intelligence":
    "Read-only markets|Statistical engines|Quantitative mathematics|Probability|Strategy research|Backtesting|Market monitoring|Derivatives analytics|Risk analysis|Forecast validation",
  Integrations:
    "Communication platforms|Data providers|Local services|External tools",
  "Privacy and security":
    "Permissions|Camera and screen controls|Local memory|Sensitive data protection|Read-only financial restrictions|User approval",
};
export const topics =
  "Java|Data structures and algorithms|Problem solving|Web development|Python|C|C++|Artificial intelligence|Software engineering|Computer architecture|Operating systems|Networking|Linux|Databases|Concurrency|Mathematics|Probability and statistics|Quantitative finance|Trading research|Market microstructure|High-performance computing|High-frequency trading research".split(
    "|",
  );
export const statuses = [
  "Verified",
  "Implemented but not independently verified",
  "Partial",
  "Experimental",
  "Planned",
] as const;
export const engineering = {
  problem: "Problem statement",
  vision: "Product vision",
  study: "Case study",
  architecture: "Architecture",
  architectureEvidence: "Architecture evidence",
  capabilities: "Features",
  decisions: "Engineering decisions",
  testing: "Testing and verification",
  limitations: "Known limitations",
  roadmap: "Roadmap",
  releases: "Release history",
};
export const researchFields = {
  question: "Research question",
  source: "Data source",
  method: "Methodology",
  model: "Mathematical model",
  assumptions: "Assumptions",
  results: "Results",
  verification: "Verification notes",
};
