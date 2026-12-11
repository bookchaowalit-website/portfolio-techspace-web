# Techspace design

**Identity (2026-12-11):** a circuit board — solder-mask green, copper traces, silkscreen labels in mono; the tool
cards are parts wired to one copper bus.

The site uses the shared **Reader shell** structure (`src/app/reader-shell.css`, `src/components/reader-shell.tsx`,
rules in `READER.md`; shell files byte for byte). The identity is a layer in `src/app/globals.css` that re-points the
`--rs-*` tokens and dresses the shell's pieces.

## Type

- Headings: **Chakra Petch** 600/700 (`--font-display`).
- Reading: **IBM Plex Sans** 400/600 (`--font-body`).
- Labels (eyebrow, meta line, tags, chips, counts, nav, footer, buttons): **JetBrains Mono** (`--font-mono`).

## Palette and contrast (WCAG, light / dark)

| Role | Light | Dark | Ratio |
|---|---|---|---|
| Board / text | `#e8f1ea` / `#0c2a1c` | `#0a2418` / `#e7f3ea` | 13.4 / 14.4 |
| Muted text | `#3d5a4a` | `#a9c4b2` | 6.6 / 8.8 (7.3 / 7.5 on cards) |
| Copper accent (links, meta) | `#8a4511` | `#e8a26a` | 6.2 / 7.7 (6.8 / 6.5 on cards) |
| Button | white on `#0f5132` | `#0a2418` on `#d98b4e` | 9.4 / 6.1 |
| Tags | `#0c2a1c` on `#d7e7dc` | `#d6eadc` on `#143d2a` | 12.0 / 9.6 |
| Field edges | `#5f7d6b` | `#6f9a80` | 3.9 / 5.2 (UI needs 3:1) |

Traces (`#b86a2c` / `#c07a3e`), via pads and the through-hole dot grid are decoration.

## Signature

- **Trace lines linking cards**: the tool list has a copper bus down the left; each card gets a branch trace and a via
  pad where it joins, and the bus runs pad to pad (pseudo-elements only, nothing for screen readers).
- Cards carry a copper pin-1 corner; the top bar is the board edge with a copper trace and a small chip mark.

## Pages

- Home: page head, a GET search and category chips (counts follow the search; only categories the content has),
  a count line, then one card per MDX write-up (category, status, experience, a few tags). Each summary is the tool's
  one-line description followed by a usage sentence built from `content/usage-evidence.json`. Empty state with a way back.
- Tool page (`/stack/[slug]`): back link, category and status tags, the h1, added date / experience / reading
  time, the real logo when the entry has one, a separate "Official site" link, my note, the MDX body, then previous/next.
- Ratings and "projects used" are not shown: they are personal notes, not evidence.
- Floor: text ≥ 12px, targets ≥ 44px, 4.5:1 text in light and dark, forced colors (traces drawn in CanvasText).
