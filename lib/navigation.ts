export const pages: Record<string, string> = {
  "/": "Home",
  "/about": "About",
  "/projects": "Projects",
  "/research": "Research",
  "/library": "Library",
  "/identity": "The Identity",
  "/sierra": "Sierra",
  "/skills": "Skills",
  "/journey": "Journey",
  "/learning": "Learning Dashboard",
  "/vision": "Vision",
  "/contact": "Contact",
};
export const markets =
  "Technical analysis|Indian equities|Futures and options|Forex|Commodities|Cryptocurrency|Trading psychology|Risk management|Probability|Statistics|Quantitative mathematics|Strategy research|Backtesting|Market microstructure|Order flow|Liquidity|Volatility|Derivatives|High-frequency trading".split(
    "|",
  );
export const subjects =
  "Computer science|Programming|Java|Data structures|Algorithms|Artificial intelligence|Mathematics|Financial markets|Quantitative finance|System engineering|Psychology|Entrepreneurship|Research and experiments".split(
    "|",
  );

export function isSierra(project: { name: string; flagship?: boolean }) {
  return project.flagship ?? project.name === "Sierra";
}
