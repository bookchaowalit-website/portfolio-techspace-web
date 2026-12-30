# Techspace design

**Identity (round 2, 2026-12-11):** a bare circuit board. Dark (the main look) is matte black with ENIG-gold
pads and traces and white silkscreen; light is the same board with a white solder mask, dark-gold pads and black
silkscreen. The theme follows the system setting. Round 1 (green solder mask, copper, pale green page) read almost the same as
Knowledge Hub and Goals (dark green header, pale green page, green search button, the same chips), so the board,
the type, the header and every control shape changed.

The site uses the shared **Reader shell** structure (`src/app/reader-shell.css`, `src/components/reader-shell.tsx`,
rules in `READER.md`; shell files byte for byte). The identity is a layer in `src/app/globals.css` that re-points the
`--rs-*` tokens and dresses the shell's pieces.

## Type

- Headings and the brand: **Space Mono** 700 (`--font-display`).
- Reading: **IBM Plex Sans** 400/600 (`--font-body`).
- Labels (eyebrow, meta line, tags, chips, counts, nav, footer, buttons): **JetBrains Mono** (`--font-mono`), mostly capitals.

## Palette and contrast (WCAG, `color-scheme: light dark`)

Dark:

| Role | Value | Ratio |
|---|---|---|
| Board / text | `#101311` / `#eef1ea` | 16.4 (15.1 on cards `#181c19`) |
| Muted text | `#aab3aa` | 8.7 / 8.0 on cards |
| Gold (links, meta, chips, nav) | `#d9ad4f` | 8.9 / 8.2 on cards |
| Button and selected chip | `#101311` on `#d9ad4f` | 8.9 |
| Tags | `#dfe4dc` on `#252a26` | 11.3 |
| Connector bar | `#eef1ea` / gold on `#07090a` | 17.5 / 9.5 |
| Field edges | `#6d776e` | 4.0 (UI needs 3:1) |

Light:

| Role | Value | Ratio |
|---|---|---|
| Board / text | `#f4f1e6` / `#161a17` | 15.6 (17.3 on cards `#fffdf6`) |
| Muted text | `#565e56` | 5.9 / 6.6 on cards |
| Dark gold (links, meta, chips, nav) | `#7a5600` | 5.9 / 6.5 on cards |
| Button and selected chip | `#ffffff` on `#7a5600` | 6.6 |
| Tags | `#3a403a` on `#e6e1d1` | 8.1 |
| Connector bar | `#161a17` / dark gold on `#e9e4d3` | 13.8 / 5.2 |
| Field edges | `#817b68` | 3.7 (UI needs 3:1) |

Traces (`#8a7034` dark, `#b39a55` light), vias and the gold fingers are decoration.

## Signature

- **Edge connector top bar**: a strip (black in dark, pale in light) whose lower edge is a row of gold fingers; the brand mark is a chip package
  (gold legs, pin-1 dot); nav links are square gold-rimmed pads, the current one filled.
- **Part footprints on a gold bus**: each tool card hangs off one gold bus by a branch trace and a square SMD pad, has
  gold pins down its left edge and a silkscreen designator (U1, U2...) in the corner (generated content with empty alt
  text, so screen readers skip it).
- Search and filters are square pads (no pills); the footer sits under a dashed V-score break line.

## Pages

- Home: page head, a GET search and category chips (counts follow the search; only categories the content has),
  a count line, then one card per MDX write-up (category, status, experience, a few tags). Each summary is the tool's
  one-line description followed by a usage sentence built from `content/usage-evidence.json`. Empty state with a way back.
- Tool page (`/stack/[slug]`): back link, category and status tags, the h1, added date / experience / reading
  time, the real logo when the entry has one, a separate "Official site" link, my note, the MDX body, then previous/next.
- Ratings and "projects used" are not shown: they are personal notes, not evidence.
- Floor: text ≥ 12px, targets ≥ 44px, 4.5:1 text in both themes, forced colors (traces, pads and fingers drawn in CanvasText).
