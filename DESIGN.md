---
name: Recall
description: Turn every conversation into knowledge. The public "pixel light" world for /, /plans and /login.
colors:
  ink: "oklch(13.5% 0.004 260)"
  ink-2: "oklch(16.5% 0.004 260)"
  ink-3: "oklch(20% 0.005 260)"
  ink-4: "oklch(23.5% 0.005 260)"
  line: "oklch(24% 0.005 260)"
  line-2: "oklch(30% 0.006 260)"
  paper: "oklch(98% 0.001 260)"
  paper-2: "oklch(92% 0.003 260)"
  mute: "oklch(74% 0.008 260)"
  soft: "oklch(64% 0.008 260)"
  dim: "oklch(63% 0.008 260)"
  recall-blue: "oklch(68% 0.16 262)"
  recall-blue-deep: "oklch(58% 0.19 262)"
  emerald: "oklch(76% 0.16 160)"
  rose: "oklch(69% 0.19 18)"
  amber: "oklch(83% 0.15 78)"
typography:
  display:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 1.1rem + 5.4vw, 6rem)"
    fontWeight: 500
    lineHeight: 0.98
    letterSpacing: "-0.04em"
    fontFeature: "'ss01', 'cv11'"
  headline:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.25rem + 2.4vw, 3.25rem)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  page-title:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.8rem + 1.6vw, 2.75rem)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  figure:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 2.2rem + 1.2vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "'tnum'"
  title:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.2vw, 1.1875rem)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.4
  chip:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.01em"
rounded:
  square: "4px"
  chip: "6px"
  btn: "10px"
  field: "12px"
  card: "20px"
spacing:
  grid-square: "20px"
  grid-pitch: "28px"
  gutter-sm: "16px"
  gutter-md: "24px"
  gutter-lg: "32px"
  section-sm: "80px"
  section-md: "112px"
  section-lg: "128px"
  header-to-body: "64px"
  container-page: "75rem"
components:
  button-primary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.btn}"
    padding: "0 16px"
    height: "40px"
    typography: "{typography.label}"
  button-primary-lg:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.btn}"
    padding: "0 22px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "#ffffff"
  button-secondary:
    backgroundColor: "oklch(100% 0 0 / 0.06)"
    textColor: "{colors.paper}"
    rounded: "{rounded.btn}"
    padding: "0 16px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "oklch(100% 0 0 / 0.11)"
  button-quiet:
    textColor: "{colors.mute}"
    rounded: "{rounded.btn}"
    padding: "0 16px"
    height: "40px"
  button-quiet-hover:
    backgroundColor: "oklch(100% 0 0 / 0.06)"
    textColor: "{colors.paper}"
  input:
    backgroundColor: "oklch(100% 0 0 / 0.035)"
    textColor: "{colors.paper}"
    rounded: "{rounded.field}"
    height: "52px"
    padding: "0 8px 0 16px"
  input-focus:
    backgroundColor: "oklch(100% 0 0 / 0.05)"
  chip:
    textColor: "{colors.mute}"
    rounded: "{rounded.chip}"
    height: "26px"
    padding: "0 10px"
    typography: "{typography.chip}"
  card:
    backgroundColor: "{colors.ink-2}"
    rounded: "{rounded.card}"
  card-raised:
    backgroundColor: "{colors.ink-3}"
    rounded: "{rounded.card}"
  nav:
    height: "72px"
    width: "{spacing.container-page}"
---

# Design System: Recall (public pages)

## Overview

**Creative North Star: "Light Through the Grid"**

Recall's public world is a near-black ink ground carrying a quiet field of small rounded squares, and a single light: a horizon frame graded grey to Recall blue to deep blue, seen only through those squares. Everything else is restrained. White Inter sets tight, large and calm; surfaces are hairline cards; colour appears only when it means something. The light is the brand. It opens the hero, lifts the real product screenshot out of the horizon, pools beside proof, and rises from the bottom of a page to close it.

The world refuses the category default for dark SaaS: a flat dark page with a soft radial glow and blue pill buttons. There is no glow that is not made of squares, no pill, no serif, and no decorative colour. Density is generous: one idea per section, a big headline with at most one supporting line, then the evidence.

**Scope.** This system governs the public pages only: `/` (landing), `/plans`, `/login`, all switched on by `data-public` on the route-group layout (`(marketing)` and `(auth)`), which imports `views/public/public.css`. The authenticated app (`/app/*`) keeps its own token system in `web/src/styles/tokens/*.css` (light and dark); never apply `--l-*` tokens, the square ground or pixel light inside the app, and never pull app tokens (`text-muted-foreground`, `bg-card`, `text-caption`) into public surfaces. `/onboarding` is the intended next surface to inherit this world.

**Key Characteristics:**
- Near-black ink ground with a 20px rounded-square field on a 28px pitch, centred columns, document-anchored rows.
- One brand light: the horizon frame graded to Recall blue, visible only through grid squares.
- Inter only; display up to 6rem at -0.04em, second display line in grey.
- Colour is semantic: emerald decision, blue task/action, rose risk/recording, amber question.
- Small, deliberate radii (6 / 10 / 12 / 20px); no pills anywhere.
- Expo-out motion, one authored entrance, breath and shimmer at rest, static and complete under reduced motion.

## Colors

A cool near-black ink scale and paper-white text, with Recall blue as the only light and four semantic hues that each carry one meaning.

### Primary
- **Recall Blue** (`recall-blue`): the world's light and its action colour. Focus outlines (2px, 3px offset), field focus rings, text selection, caret, included-feature checks, trial notes, the task chip, the ambient glow under the primary button. In the pixel light it is the grade, not a fill.
- **Deep Recall Blue** (`recall-blue-deep`): the colour layer that grades the horizon frame (`mix-blend-color`) and the canvas blend in pixel pools; the deep end of the light.

### Secondary (semantic)
- **Decision Emerald** (`emerald`): decisions only.
- **Risk Rose** (`rose`): risks, recording state, and form errors (invalid field ring, alert panel).
- **Question Amber** (`amber`): open questions only.

### Neutral
- **Ink** (`ink`): the page ground and the browser surface behind it (`html:has([data-public])`).
- **Ink 2 / 3 / 4** (`ink-2`, `ink-3`, `ink-4`): resting card, raised card, deepest inset layer.
- **Line / Line 2** (`line`, `line-2`): hairlines on cards and dividers; the stronger one rings raised cards and fields.
- **Paper / Paper 2** (`paper`, `paper-2`): primary text and the primary button face; a softened paper for secondary emphasis.
- **Mute** (`mute`): supporting copy, leads, nav links at rest.
- **Soft** (`soft`): tertiary copy, excluded plan features, icon buttons at rest.
- **Dim** (`dim`): the quietest readable grey, held at ≥4.5:1 on ink and on cards; placeholders and "not included" marks.

### Named Rules
**The One Light Rule.** Recall blue is the only light in the world, and it is only ever seen through grid squares. No soft radial glows, gradient blobs or coloured backgrounds stand in for it.

**The Meaning-Only Rule.** Emerald, blue, rose and amber each mean one thing (decision, task/action, risk/recording, question). Never use them for decoration, variety or section theming; if nothing is being classified, the surface is ink, line and paper.

## Typography

**Display Font:** Inter Variable (with ui-sans-serif, system-ui)
**Body Font:** Inter Variable
**Label/Mono Font:** Inter, with tabular numerals (`l-num`) for prices and figures

**Character:** One family, set with stylistic sets `ss01` and `cv11` on the whole world. Display is large and tight; hierarchy comes from size, weight and the paper-to-grey step, never from a second face.

### Hierarchy
- **Display** (500, clamp to 6rem, 0.98, -0.04em): the hero headline only. Two lines; the second line drops to paper at 56% opacity.
- **Headline** (600, clamp 2rem to 3.25rem, 1.04, -0.035em, max 18ch, balanced): every section title, through the shared section-title style.
- **Page title** (500, clamp to 2.75rem, 1.02, -0.04em): short task pages such as sign-in.
- **Figure** (600, clamp to 3.5rem, 1, -0.04em, tabular): plan prices.
- **Title** (600, 20px, -0.02em): card titles such as plan names.
- **Lead** (400, clamp 1.0625rem to 1.1875rem, 1.6, mute, max 44ch): the one supporting line under a headline; the hero sentence uses paper at 80%.
- **Body** (400, 15px, 1.5): card copy and feature lists.
- **Label** (500, 14px): field labels, nav links, buttons (16px on large buttons).
- **Chip** (600, 13px, +0.01em): semantic chips.

### Named Rules
**The One Face Rule.** Inter only. No serif accents, no display face, no mono for decoration.

**The Grey Second Line Rule.** A two-line display headline states the claim in paper and lands its second half in grey; that step is the hierarchy.

**The No-Kicker Rule.** No eyebrow or kicker labels above headlines, no small uppercase tracked labels. A section opens with its headline.

## Layout

The page sits on a fixed geometric grid: 20px squares, 4px corners, a 28px pitch, one square centred on the page (`background-position: 50% 0`), rows anchored to the top of the document. The CSS ground and every canvas that draws light share this geometry (`views/public/pixel/grid.ts`), so a lit square always lands exactly on a resting one.

Content lives in a 75rem page container with 16 / 24 / 32px gutters (mobile / sm / lg). Sections own the vertical rhythm through the shared section shell: 80 / 112 / 128px of block padding, 20px from headline to lead, 56 / 64px from header to body. Headers are left-aligned or centred, never both in one section. The nav is fixed, 64px tall on mobile and 72px from sm, with the wordmark left, four links centred and actions right; below md the links move into a right-hand sheet.

Pixel pools and the hero light reach past their containers. The `[data-public]` root clips horizontal overflow (`overflow-x: clip`) so they never cause a horizontal scroll, and every element hosting a pool must be `isolate` so the pool's `-z-10` canvas sits behind its content and above the ground. Pools hide or go still on small screens: the shimmer loop runs only at ≥1024px and without reduced motion.

## Elevation & Depth

Depth is tonal first: ink, then ink-2 for cards, ink-3 for raised cards, each ringed with an inset hairline rather than a border. Shadows are soft, deep and offset downward with a negative spread, so a card floats on the ground without a visible halo; each carries a 1px inner top highlight. The light itself sits behind content (`-z-10`) and is never a shadow.

### Shadow Vocabulary
- **Card** (`0 1px 0 oklch(100% 0 0 / 0.04) inset, 0 24px 48px -28px oklch(0% 0 0 / 0.7)`): resting cards.
- **Float** (`0 1px 0 oklch(100% 0 0 / 0.05) inset, 0 40px 90px -40px oklch(0% 0 0 / 0.85)`): raised cards, the hero screenshot frame, the highlighted plan.
- **Primary glow** (`0 10px 28px -14px oklch(68% 0.16 262 / 0.55)`): under the paper primary button only.
- **Field focus** (`inset 0 0 0 1px recall-blue, 0 0 0 4px oklch(68% 0.16 262 / 0.18)`): focused fields; the error variant swaps in rose at 14%.

### Named Rules
**The Hairline-Not-Border Rule.** Containers are outlined with inset box-shadow hairlines (`line`, `line-2`), never with CSS borders that shift layout; dividers inside cards use a 1px `line` top border.

## Shapes

Every shape echoes the grid square: small, rounded, never fully round. Radii are a fixed ladder: 4px grid squares and link focus targets, 6px chips, 10px buttons, 12px fields and alert panels, 20px cards. Nested frames step their radius concentrically (the hero screenshot sits at 16px inside a 22px raised frame with 6 to 8px of padding). Small marks are squares: the chip's 5px dot and the loading mark use 1.5px corners.

### Named Rules
**The No-Pill Rule.** Nothing is fully rounded: no pill buttons, pill chips or round avatars in the public chrome. The founder dislikes pills and the world is made of squares.

## Components

### Buttons
Calm, solid, slightly tactile.
- **Shape:** gently squared (10px).
- **Sizes:** md 40px high, 16px padding, 14px text; lg 52px high, 22px padding, 16px text. Weight 500, 8px icon gap, 16px icons.
- **Primary:** paper face, ink text, a soft Recall blue glow beneath; hover brightens to pure white.
- **Secondary:** 6% white wash ringed by a 16% white inset hairline; hover lifts the wash to 11%.
- **Quiet:** mute text, no fill; hover gives paper text on a 6% wash. Used for nav and icon buttons.
- **States:** press nudges down 1px; disabled at 55% opacity; an optional trailing arrow slides 2px right on hover. Loading replaces the leading icon with three 5px squares pulsing in turn (160ms stagger). Transitions run 180ms (colour) and 320ms (transform) on the world easing.

### Chips
- **Style:** 26px high, 6px corners, 13px semibold text in the kind's colour over a 14% tint of the same colour, led by a 5px square dot.
- **Kinds:** decision (emerald), task (blue), risk (rose), question (amber), neutral (mute), set by `data-kind`. Chips classify; they are not buttons or filters.

### Cards / Containers
- **Corner Style:** 20px.
- **Background:** ink-2 resting, ink-3 raised.
- **Shadow Strategy:** Card and Float from the vocabulary above, each with an inset hairline (`line` / `line-2`).
- **Highlighted plan:** a raised card whose hairline is Recall blue at 45%.
- **Internal Padding:** 20 to 28px (p-5 to p-7).

### Inputs / Fields
- **Style:** 52px high, 12px corners, a 3.5% white well ringed by a `line-2` hairline, 16px paper text, `dim` placeholders, Recall blue caret.
- **Hover:** the hairline steps up to `oklch(38% 0.006 260)`.
- **Focus:** a Recall blue hairline plus a 4px blue ring at 18%; the native outline is suppressed in favour of this.
- **Error:** the same construction in rose (ring at 14%), with a 14px rose message below. Inline icon buttons inside fields are 40px with 9px corners.

### Navigation
Fixed, 64 / 72px, max 75rem. Links are 14px medium `mute`, turning paper on hover, with 4px-radius focus targets. Right side: Sign in (quiet) and a paper Start free; signed-in visitors see Dashboard. Below md a single quiet 44px menu button opens a right sheet on ink-2 with 16px links on 10px-radius hover washes.

### Pixel Light (signature)
The hero light and pixel pools are one material: the horizon frame (`/landing/horizon.avif`, ported from the recall-waitlist site) desaturated and contrasted, then graded with Recall blue, shown only inside the page's grid squares.
- **Hero veil:** solid light to its horizon row, then from 74% of its height the picture breaks into squares that shimmer and thin out with depth until only the ground remains. It spills behind the product screenshot.
- **Entrance (once):** over ~3.4s the horizon row lights from the centre outward (0.1 to 0.7s), then the picture opens square by square away from it (0.75 to 2.9s). The copy and screenshot then rise in (1.1s, 18px, blur 10px to 0), staggered from 0.55s to 1.45s.
- **At rest:** a high-contrast frame breathes outward from the horizon every 7.6s, rays turn ±3° over 22s, the frame drifts over 28s; all pause off screen.
- **Pools:** `ellipse` (a puddle, brightest at its heart) beside proof and under demos; `rise` (light rising from a bottom edge) at the foot of the footer and of /login. Squares are whole near the heart and scatter and dim toward the edge, each on its own slow cycle.

## Do's and Don'ts

### Do:
- **Do** put every new public surface under a `data-public` layout and build it from `--l-*` tokens, `l-btn`, `l-input`, `l-chip`, `l-card` / `l-card-raised` and the shared section-title / section-lead styles.
- **Do** keep the component classes in `@layer components` so Tailwind utilities on the same element (sizes, widths, radii) win.
- **Do** seat any light or lit square on the shared grid (20px square, 28px pitch, 4px corner, centred columns, document rows).
- **Do** give every pool's host `isolate`, and rely on the root's `overflow-x: clip` rather than clipping pools by hand.
- **Do** use the expo-out easing `cubic-bezier(0.16, 1, 0.3, 1)` and animate only transform, opacity and blur.
- **Do** render static, complete content under reduced motion: no entrance, no breath, no shimmer, all copy visible.
- **Do** use the real product screenshot as hero proof.

### Don't:
- **Don't** use pill shapes for buttons, chips or fields; stay on the 6 / 10 / 12 / 20px ladder.
- **Don't** add eyebrow or kicker labels, or small uppercase tracked labels, above headlines.
- **Don't** add a serif or any second typeface.
- **Don't** use semantic colours decoratively, or add a soft radial glow, gradient blob or blue background in place of pixel light.
- **Don't** author a second entrance, cursor trails or sound; the world has one entrance.
- **Don't** apply the public tokens, ground or light inside the authenticated app, or app tokens inside public pages.
- **Don't** fabricate testimonials, customer logos or metrics to fill space.
