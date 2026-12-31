// The HTTP routes, the site's own client for them, the MCP server, the pages and the sitemap of one running build agree.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { fetchDiscovery, fetchSchema, fetchStacks } from "../../src/lib/mcp/client.ts";

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Run these tests with `npm run test:server`.");
const SITE = "https://techspace.bookchaowalit.com";

const mcp = new Client({ name: "integration-test", version: "1.0.0" });
before(() => mcp.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/api/mcp`))));
after(() => mcp.close());
const tool = async (name, args) => {
  const answer = await mcp.callTool({ name, arguments: args });
  assert.ok(!answer.isError, `${name}: ${answer.content?.[0]?.text}`);
  return JSON.parse(answer.content[0].text);
};

/** The content files themselves: slug and name of every page. */
const root = new URL("../../content/stacks/", import.meta.url);
const pages = readdirSync(root, { recursive: true })
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => ({
    file,
    slug: file.split("/").pop().replace(/\.mdx$/, ""),
    name: readFileSync(new URL(file, root), "utf8").match(/^name: ["']?(.*?)["']?$/m)[1],
  }));

test("the discovery document names endpoints that all answer", async () => {
  const { endpoints } = await fetchDiscovery(BASE);
  assert.ok(endpoints.length > 0);
  for (const path of endpoints) assert.equal((await fetch(BASE + path)).status, 200, path);
  assert.equal(typeof (await fetchSchema(BASE)), "object");
});

test("reading the stacks page by page gives the whole list, and a category gives its part of it", async () => {
  const all = await fetchStacks({ baseUrl: BASE });
  assert.equal(all.items.length, all.total);
  const paged = [];
  for (let offset = 0; offset < all.total; offset += 5) paged.push(...(await fetchStacks({ baseUrl: BASE, limit: 5, offset })).items);
  assert.deepEqual(paged, all.items);
  const { category } = all.items[0];
  const part = await fetchStacks({ baseUrl: BASE, category });
  assert.deepEqual(part.items, all.items.filter((item) => item.category === category));
});

test("the MCP tools give the same stacks as the HTTP route", async () => {
  const all = await fetchStacks({ baseUrl: BASE });
  assert.deepEqual((await tool("list_stacks", {})).items, all.items);
  for (const item of all.items) assert.deepEqual(await tool("get_stack", { id: item.id }), item);
  const found = await tool("search_stacks", { q: all.items[0].name });
  assert.ok(found.items.some((item) => item.id === all.items[0].id));
  assert.equal((await tool("site_summary", {})).total, all.total);
});

test("a client that sends the list's ETag back gets 304 and no body", async () => {
  const first = await fetch(`${BASE}/api/mcp/data/stacks`);
  const etag = first.headers.get("etag");
  const again = await fetch(`${BASE}/api/mcp/data/stacks`, { headers: { "if-none-match": etag } });
  assert.equal(again.status, 304);
  assert.equal(again.headers.get("etag"), etag);
  assert.equal(await again.text(), "");
});

test("the sitemap, the home page and MCP's page reader show every content file", async () => {
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replace(SITE, ""));
  assert.deepEqual(listed.filter((path) => path.startsWith("/stack/")).sort(), pages.map((page) => `/stack/${page.slug}`).sort());
  const home = await (await fetch(BASE)).text();
  for (const page of pages) {
    assert.ok(home.includes(`href="/stack/${page.slug}"`), page.slug);
    const response = await fetch(`${BASE}/stack/${page.slug}`);
    assert.equal(response.status, 200, page.slug);
    assert.ok((await response.text()).includes(`>${page.name}</h1>`), page.name);
    const summary = await tool("page_summary", { path: `stacks/${page.file.replace(/\.mdx$/, "")}` });
    assert.equal(summary.headings.length > 0 || summary.excerpt.length > 0, true, page.slug);
  }
});
