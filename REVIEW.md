# Review: what to borrow, how to look great, and UX

December 2026. Three questions: what Showdeck should take from Storybook; what makes the doc
sites of MUI, Ant Design, shadcn/ui, Vercel (Geist), Radix and D3 look so good, and how Showdeck
users could build sites like them; and how the site's UX holds up today.

## The short version

Ranked by value for the effort. Each item is explained further down.

| #   | What                                                                 | Why                                                               | Size   |
| --- | -------------------------------------------------------------------- | ----------------------------------------------------------------- | ------ |
| 1   | `brand` config: logo, accent color, font, favicon                    | The first thing that makes a site feel like _yours_               | Small  |
| 2   | `layout` per deck: `centered` / `padded` / `fullscreen`              | Small components floating top-left in a big box look unfinished   | Small  |
| 3   | "On this page" table of contents on component pages                  | Long pages (examples, then API) are hard to scan                  | Small  |
| 4   | Example toolbar: theme, direction, viewport, fullscreen, open in dev | Storybook's best feature, on every example and not only in `/dev` | Medium |
| 5   | Collapsible code ("Show code", long code folds after ~12 lines)      | MUI, Ant Design and shadcn all do it; pages get half as long      | Small  |
| 6   | Theme presets: 2–3 token files (default, minimal, rounded)           | A beautiful site with one line of config                          | Medium |
| 7   | Install command with npm / pnpm / yarn / bun tabs                    | shadcn and MUI do it; everyone copies it                          | Small  |
| 8   | `showdeck test`: render every deck, run axe, fail on errors          | Storybook's test runner; free CI coverage for every library       | Medium |
| 9   | Prev / next links, "Edit this page", last updated                    | Standard on every big doc site                                    | Small  |
| 10  | Layout slots: replace Header, Footer, HomePage                       | The `ui` adapter covers widgets; this covers the page frame       | Medium |
| 11  | Human labels for controls by default (`readonly` → "Read only")      | Controls look unfinished next to the rest                         | Small  |
| 12  | `llms.txt` and "Copy page as Markdown"                               | shadcn, Vercel and Stripe do it; AI tools read docs this way now  | Small  |

## 1. Storybook: what to take, what to leave

Showdeck already covers Storybook's core: stories (decks), args and controls (`controls`),
actions (the events panel), autodocs (`PropsTable`, API extraction), decorators (`preview.wrappers`),
global setup (`preview.setup`), themes and RTL, viewports, and composition (several `products`).

**Worth taking**

- **Toolbar on every example.** Storybook's toolbar (theme, locale, direction, viewport,
  backgrounds, measure, outline) is its most loved feature. Showdeck has theme, direction and
  viewport, but only on `/dev` pages. Give each example a small toolbar: theme, direction,
  viewport, fullscreen, "open in dev mode". It can stay hidden until you hover the example.
- **`parameters.layout`.** Storybook's `centered | padded | fullscreen` per story, with defaults
  per file and globally. Showdeck needs this: today a small badge sits top-left in a 160px hero.
  It would be one more field in `decks.meta.ts`, plus a folder-wide default (`'*': { layout: 'centered' }`).
- **Backgrounds.** A choice of preview background (plain, checkered for transparency, dark).
  Useful for icons, overlays, and showing a component's real edges.
- **Conditional and grouped controls.** Storybook's `argTypes.if` (show `size` only when
  `variant` is set) and `table.category` (group into "Appearance", "Behavior", "Events"). Big
  components with 20+ props need this.
- **Test runner.** Storybook renders every story in CI and fails on errors, with a11y checks
  through the axe addon. Showdeck already runs axe in its own e2e tests; a `showdeck test` command
  would give every library the same check with no setup.
- **Manager theming.** Storybook's `create({ brandTitle, brandUrl, brandImage, colorPrimary })`
  is a 5-line way to brand the UI. Showdeck has `tokens` (powerful but you write CSS); a small
  `brand` config would cover the common case (item 1 above).
- **Keyboard shortcuts.** Showdeck has `/` and ⌘K for search. Add a shortcut for the sidebar
  and one for fullscreen previews, and list them (`?`).

**Leave behind**

- **Source transforms** (`parameters.docs.source.transform`): the shown code differs from the
  file, which breaks D2. `decks.meta.ts` solves the same problem cleanly.
- **The addon panel system.** Powerful but heavy; most teams use the same five addons. Build
  those five into Showdeck instead.
- **CSF's story objects** (`args`, `render`, `play` on a big object): decks as plain files read
  better, and they are what users copy.
- **The two-app split** (manager + docs mode). Showdeck's single site, with `/dev` for authors, is
  simpler for readers.

## 2. Beautiful sites: what MUI, Ant Design, shadcn, Vercel, Radix and D3 do

What they have in common, roughly in order of how much it matters:

1. **A strong brand in very few pieces.** A logo, one accent color, a good font (Geist, Inter),
   generous whitespace. Vercel's Geist site is mostly typography and a fine grid.
2. **The preview is a stage.** Component centered on a calm surface (shadcn adds a subtle dotted
   pattern, Vercel a grid), with a border and rounded corners. Code below or in a tab.
3. **Code folds away.** MUI and Ant Design show a "show code" toggle; shadcn has Preview / Code
   tabs. Long code opens to a few lines with "Expand".
4. **Per-example toolbar.** MUI: copy, JS/TS, open in CodeSandbox / StackBlitz, reset. Ant
   Design: expand code, open in CodeSandbox, debug mode.
5. **"On this page" on the right.** Every one of them, for long pages.
6. **An overview gallery.** Ant Design's component overview has a small illustration per
   component; D3's gallery is a wall of thumbnails. Showdeck's product page already shows live
   thumbnails: a strong start.
7. **Install commands with package-manager tabs** (npm, pnpm, yarn, bun), and a CLI for adding
   components (shadcn).
8. **Live theming.** shadcn's theme picker and Ant Design's theme editor change the CSS
   variables of every preview on the page. A wow moment, and it sells the library.
9. **Accessibility as content.** Radix lists keyboard interactions and ARIA per component, next
   to the props table.
10. **Navigation polish.** ⌘K search, prev / next at the bottom, "Edit this page", version
    picker, language picker.

### How a Showdeck user gets there

Showdeck already has the right layers. They need filling in, from the easiest to the most
powerful:

| Layer              | Today                                                                              | Add                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Config**         | `title`, `description`, `dir`, `lang`                                              | `brand: { logo, logoDark, accent, font, favicon }`, `layout` defaults, `editUrl`, `socials`       |
| **Tokens**         | `tokens`: a CSS file mapping `--sd-*`                                              | Ship presets (`showdeck/themes/minimal.css`, `…/rounded.css`) and a token reference page          |
| **Widgets**        | `ui` adapter: swap buttons, tabs, tables                                           | Already right. MUI or Ant Design users can build the site from their own components               |
| **Page frame**     | none                                                                               | Slots: `Header`, `Footer`, `HomePage`, `ComponentHeader`, `NotFound`                              |
| **Content blocks** | `Hero`, `Example`, `Playground`, `DoDont`, `FeatureGrid`, `Usage`, `mdxComponents` | `Tabs`, `Steps`, `Callout`, `ColorPalette`, `TokenTable`, `IconGallery`, `Keyboard` (Radix-style) |
| **Pages**          | `pages`: extra MDX pages                                                           | A home-page layout with hero and gallery; guide pages in the sidebar                              |

The `ui` adapter is the standout: MUI's and Ant Design's docs are built with their own
components, and Showdeck lets any library do the same. It deserves a showcase: an example
adapter built from a real library's components, documented as a recipe.

**Suggested first milestone, "looks great by default":** `brand` config, `layout: centered` as
the hero default, a dotted preview stage, collapsible code, the right-hand table of contents,
package-manager tabs and prev / next links. None of it needs new dependencies.

## 3. UX review of the site today

I screenshotted every kind of page (home, product, component, dev, 404) in light, dark and on a
phone (390px), for the playground and the demo library.

**Fixed now** (pushed):

- **Phone: pages scrolled sideways.** A long code line made the whole page 590–640px wide on a
  390px phone. Long content now scrolls inside its own box.
- **Phone: the menu filled the top of every page.** It now folds behind a Menu button and
  closes when you pick a page.
- **Phone: header text wrapped** ("Acme / UI", "Dev / mode"). The product and dev links move to
  the menu on small screens.
- **Code sometimes stayed uncolored.** A code panel that rendered just before the highlighter
  finished loading kept plain text. Found by a test that failed 12 times out of 15; now 30 of 30
  pass.

**Still to do** (in priority order):

1. **Empty hero space.** The hero is at least 160px tall, and a small component sits in its
   top-left corner, so most of the box is empty. Center it (the `layout` item above).
2. **Tiny thumbnails.** On the product page, previews are scaled down and pinned top-left, so a
   badge is a few pixels wide. Center and scale them to fit.
3. **No table of contents** on long component pages (examples, playground, usage, API).
4. **Code always fully open.** The Variants code is 16 lines; a page with five examples is
   mostly code. Fold after ~12 lines.
5. **Header repeats the product name** when there is one product ("Acme UI" brand and "Acme UI"
   link). Hide the product links when there is only one.
6. **Raw prop names as control labels** (`value`, `max`, `readonly`), while authors write
   "Label". Humanize by default.
7. **"Edit" is a button and "Open in dev mode" is a link**, side by side, in different styles.
   Make both quiet text buttons.
8. **Empty "Default" cells** in API tables. Show "—".
9. **"Recently updated" on the home page** lists every component on the same date in a fresh
   clone or CI build without git history. Hide it when all dates are equal.
10. **The home page is sparse** with one product: a title, one card and a list. A hero and the
    component gallery straight on the home page would fill it well.

Dark mode looks good: contrast is fine, previews follow the site, and code colors are readable.
Keyboard navigation and axe checks already pass in the e2e tests.

## 4. The ESLint error in `decks.meta.ts`

"Unsafe assignment of an error typed value" means ESLint could not find the `DecksMeta` type,
so it treats `decks` as an unknown value. I get exactly that message when I import a type name
that doesn't exist.

Here, and on Windows in CI, `pnpm lint` passes: the type exists and resolves. So the error comes
from the editor's ESLint, which still has the code from before `DecksMeta` was added (it was
added in a recent pull). To fix:

1. Run `pnpm install` (cheap; makes sure the workspace links are current).
2. In VS Code: Command Palette → **ESLint: Restart ESLint Server**, then
   **TypeScript: Restart TS Server**.

If it still shows, run `pnpm lint` in a terminal and send me the output.

While checking this on Windows, CI found a real Windows problem: git turns line endings into
CRLF there, and Prettier then flags every file. A `.gitattributes` now keeps LF everywhere.
