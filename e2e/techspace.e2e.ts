import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import matter from "gray-matter";
import { expect, open, test } from "./fixtures";

// What the site should show is read from the content files, not from the app.
const CONTENT = join(__dirname, "../content/stacks");
const stacks = readdirSync(CONTENT, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => {
    const { data } = matter(readFileSync(join(CONTENT, file), "utf8"));
    return {
      slug: basename(file).replace(/\.mdx?$/, ""),
      name: String(data.name),
      category: String(data.category),
    };
  });
const inFrontend = stacks.filter((stack) => stack.category === "Frontend").length;
const status = (page: import("@playwright/test").Page, text: string) =>
  expect(page.getByRole("status").filter({ hasText: text })).toBeVisible();
const MCP_HEADERS = {
  accept: "application/json, text/event-stream",
  "content-type": "application/json",
};
/** The MCP endpoint answers as JSON or as one server-sent event; both carry one JSON-RPC message. */
const message = (body: string) =>
  JSON.parse(body.includes("data:") ? body.split("data:")[1].trim() : body);

test("home: lists every tool, a category chip and a search narrow it, and the choice survives reload", async ({
  page,
}) => {
  await open(page);
  expect(stacks.length).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The tools I use, and why.");
  await status(page, `${stacks.length} tools`);

  await page
    .getByRole("navigation", { name: "Category" })
    .getByRole("link", { name: /^Frontend/ })
    .click();
  await expect(page).toHaveURL((url) => url.searchParams.get("category") === "Frontend");
  await status(page, `Showing ${inFrontend} of ${stacks.length} tools in Frontend`);
  await page.reload();
  await status(page, `Showing ${inFrontend} of ${stacks.length} tools in Frontend`);

  await page.getByRole("searchbox", { name: "Search tools" }).fill("hooks");
  await page.getByRole("searchbox", { name: "Search tools" }).press("Enter");
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get("q") === "hooks" && url.searchParams.get("category") === "Frontend",
  );
  await status(page, `Showing 1 of ${stacks.length} tools in Frontend`);
  await expect(page.getByRole("link", { name: "React", exact: true })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search tools" }).fill("zzz-no-such-tool");
  await page.getByRole("searchbox", { name: "Search tools" }).press("Enter");
  await expect(page.getByRole("heading", { name: "No tool matches" })).toBeVisible();
  await page.getByRole("link", { name: "Show all tools" }).click();
  await status(page, `${stacks.length} tools`);
});

test("a tool page shows its write-up, an outside link and a way to the next tool", async ({
  page,
  request,
}) => {
  await open(page);
  await page.getByRole("link", { name: "React", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("React");
  await expect(page.getByText("Added")).toBeVisible();
  await expect(page.getByRole("link", { name: /Official site/ })).toHaveAttribute(
    "href",
    "https://react.dev",
  );
  await expect(page.getByText("My note:")).toBeVisible();

  const pager = page.getByRole("navigation", { name: "More tools" });
  await expect(pager.getByRole("link")).toHaveCount(2);
  await pager.getByRole("link", { name: /Next tool/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("React");
  await page.getByRole("link", { name: "← All tools" }).click();
  await status(page, `${stacks.length} tools`);

  for (const stack of stacks)
    expect((await request.get(`/stack/${stack.slug}`)).status()).toBe(200);
  const missing = await request.get("/stack/no-such-tool");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("Page not found");
});

test("the MCP endpoint lists its tools and answers with the real stacks", async ({ request }) => {
  const rpc = async (method: string, params: unknown) =>
    message(
      await (
        await request.post("/api/mcp", {
          headers: MCP_HEADERS,
          data: { jsonrpc: "2.0", id: 1, method, params },
        })
      ).text(),
    );

  const listed = await rpc("tools/list", {});
  expect(listed.result.tools.map((tool: { name: string }) => tool.name).sort()).toEqual([
    "get_stack",
    "list_stacks",
    "page_summary",
    "render_stack_markdown",
    "roll_dice",
    "search_stacks",
    "site_summary",
  ]);
  const all = JSON.parse(
    (await rpc("tools/call", { name: "list_stacks", arguments: {} })).result.content[0].text,
  );
  expect(JSON.stringify(all)).toContain("React");
  const frontend = JSON.parse(
    (await rpc("tools/call", { name: "list_stacks", arguments: { category: "Frontend" } })).result
      .content[0].text,
  );
  expect(JSON.stringify(frontend)).not.toContain("Databricks");
  const found = JSON.parse(
    (await rpc("tools/call", { name: "search_stacks", arguments: { q: "rust" } })).result.content[0]
      .text,
  );
  expect(JSON.stringify(found)).toContain("Rust");
  const die = (await rpc("tools/call", { name: "roll_dice", arguments: { sides: 6 } })).result
    .content[0].text;
  expect(die).toMatch(/You rolled a [1-6]!$/);
});

test("the MCP endpoint is readable from another site (CORS) and describes itself", async ({
  request,
}) => {
  const answer = await request.post("/api/mcp", {
    headers: MCP_HEADERS,
    data: {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "e2e", version: "1" },
      },
    },
  });
  expect(answer.headers()["access-control-allow-origin"]).toBe("*");
  const discovery = await request.get("/api/mcp/discovery");
  expect(discovery.status()).toBe(200);
  expect(await discovery.text()).toContain("mcp");
  expect((await request.get("/api/mcp/health")).status()).toBe(200);
});

test("security headers, 404 page, redirect of the old list, sitemap, robots and health", async ({
  request,
}) => {
  const home = await request.get("/");
  expect(home.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  expect(home.headers()["content-security-policy"]).toBe(
    "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com",
  );
  expect((await request.get("/no-such-page")).status()).toBe(404);
  const moved = await request.get("/more-projects", { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toBe("https://bookchaowalit.com/");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const stack of stacks) expect(sitemap).toContain(`/stack/${stack.slug}`);
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await (await request.get("/api/health")).json()).status).toBe("ok");
});
