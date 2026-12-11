import evidence from "../../content/usage-evidence.json";

/** One live site that uses a tech. Only the public site host and URL are kept (repository names stay out of the page). */
export type UsageSite = { site: string; url: string };

export type Usage = {
  /** Live sites whose own repository files use the tech. */
  count: number;
  /** Live sites checked in total. */
  live: number;
  /** The usageExamples that the evidence confirms, in the order the write-up lists them. */
  sites: UsageSite[];
  /** Status "Learning": the wording for a tech with no live use yet. */
  learning: boolean;
};

type Evidence = { live_sites: number; techs: Record<string, { count: number; sites: UsageSite[] }> };

/** Counts come from scripts/tech-usage-evidence.py, which reads the Vercel registry and the repository files. */
const data = evidence as Evidence;

/** How the owner uses a tech. A named example that the evidence does not confirm is dropped, never shown. */
export function usageFor(slug: string, status: string, examples: string[] = []): Usage {
  const found = data.techs[slug]?.sites ?? [];
  const sites = examples
    .map((host) => found.find((item) => item.site === host))
    .filter((item): item is UsageSite => item !== undefined);
  return { count: found.length, live: data.live_sites, sites, learning: status === "Learning" };
}

/** Plain-text sentence for the list. Only states what the evidence shows; a tech with no live use says so. */
export function usageSentence(usage: Usage): string {
  if (usage.count === 0) {
    return usage.learning ? "Learning it; not used in a live project yet." : "Want to learn it; not used in a live project yet.";
  }
  const names = usage.sites.map((item) => item.site);
  const including = names.length ? `, including ${joinWords(names)}` : "";
  return `Used in ${usage.count} of my ${usage.live} live sites${including}.`;
}

/** "a", "a and b", "a, b and c". */
export function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
