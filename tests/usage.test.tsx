import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import evidence from "../content/usage-evidence.json";
import { HomeView, UsageLine } from "@/components/stack-views";
import { getAllTechStacks } from "@/lib/mdx";
import { joinWords, usageFor, usageSentence } from "@/lib/usage";

describe("usage evidence file", () => {
  it("counts each tech from the sites listed, and keeps only public site URLs", () => {
    expect(evidence.live_sites).toBeGreaterThan(0);
    for (const tech of Object.values(evidence.techs)) {
      expect(tech.count).toBe(tech.sites.length);
      expect(new Set(tech.sites.map((site) => site.site)).size).toBe(tech.sites.length);
      for (const site of tech.sites) expect(site.url).toMatch(/^https:\/\//);
    }
    expect(JSON.stringify(evidence)).not.toContain("repository");
  });

  it("covers every tool in the catalogue", () => {
    for (const stack of getAllTechStacks()) expect(evidence.techs).toHaveProperty(stack.slug);
  });
});

describe("usage wording", () => {
  it("names only the examples the evidence confirms, in the order written", () => {
    for (const stack of getAllTechStacks()) {
      const examples = stack.usageExamples ?? [];
      expect(usageFor(stack.slug, stack.status, examples).sites.map((site) => site.site)).toEqual(examples);
    }
  });

  it("states the live-site count from the evidence, and never more sites than it has", () => {
    for (const stack of getAllTechStacks()) {
      const usage = usageFor(stack.slug, stack.status, stack.usageExamples);
      if (usage.count === 0) continue;
      expect(usage.count).toBeLessThanOrEqual(usage.live);
      expect(usageSentence(usage)).toMatch(new RegExp(`^Used in ${usage.count} of my ${usage.live} live sites`));
    }
  });

  it("says plainly when a tech has no live use, using the status for the verb", () => {
    const none = { count: 0, live: 48, sites: [], learning: true };
    expect(usageSentence(none)).toBe("Learning it; not used in a live project yet.");
    expect(usageSentence({ ...none, learning: false })).toBe("Want to learn it; not used in a live project yet.");
  });

  it("joins names as an English list", () => {
    expect(joinWords([])).toBe("");
    expect(joinWords(["a"])).toBe("a");
    expect(joinWords(["a", "b"])).toBe("a and b");
    expect(joinWords(["a", "b", "c"])).toBe("a, b and c");
  });

  it("drops an example that the evidence does not confirm instead of showing it", () => {
    expect(usageFor("react", "Using Now", ["not-a-real-site.example"]).sites).toEqual([]);
  });
});

describe("pages show the reason per tool", () => {
  it("home lists a usage sentence for every tool and no longer shows the internal MDX line", () => {
    const stacks = getAllTechStacks();
    const html = renderToStaticMarkup(<HomeView stacks={stacks} query="" category="" />);
    const sentences = html.match(/Used in \d+ of my \d+ live sites|not used in a live project yet/g) ?? [];
    expect(sentences).toHaveLength(stacks.length);
    expect(html).not.toContain("MDX");
  });

  it("tool page links each named site to its URL", () => {
    const usage = usageFor("react", "Using Now", ["bookchaowalit.com", "game-collection.bookchaowalit.com"]);
    const html = renderToStaticMarkup(<UsageLine usage={usage} />);
    for (const site of usage.sites) {
      expect(html).toContain(`href="${site.url}"`);
      expect(html).toContain(`>${site.site}</a>`);
    }
    expect(html).toContain(`Used in ${usage.count} of my ${usage.live} live sites, including`);
  });
});
