# PiShop Storefront — Look & Feel (LAF) Guidelines

Normative spec for the storefront (`pishop-frontend`). Visual reference: the **Dana** theme mockups (dark header/footer, white content, gold accent, black CTAs).
The admin panel (`pi-shop-admin`) has its own LAF (`@pilab/laf`, dark-only, Lato, radius ≤ 4px) — **do not mix the two**.

If this document and `src/globals.css` disagree, fix them in the same change.

## 0. Hard rules

| # | Rule | How to check |
|---|------|--------------|
| R1 | **No raw colours in components.** Use token utilities (`bg-primary`, `bg-cta`, `bg-dana-dark`, `text-muted-foreground`). | grep `#[0-9a-f]{3,8}`, `bg-\[#`, `text-\[#` in `*.tsx` |
| R2 | **No Tailwind palette colours** (`gray-*`, `neutral-*`, `yellow-*`, `blue-*`, `red-*`, `zinc-*`) in components. Map to tokens (§1). | grep `(bg\|text\|border)-(gray\|neutral\|yellow\|blue\|red)-` |
| R3 | **Two font families only**: Montserrat (headings/UI caps) and Lato (body). Inter is removed. | `next/font` imports in `app/(frontend)/layout.tsx` |
| R4 | **Radius from the scale only** (§3). `rounded-full` is for pill CTAs, circular badges and icon buttons — never for inputs, cards or images. | grep `rounded-` |
| R5 | **Forms use the shared components** (`Input`, `FloatingLabelInput`, `Checkbox`, `RadioGroup`, `Button`). No ad-hoc `<input>` styling, no `.input[type=text]` global. | |
| R6 | **Spacing on the 4px grid** (Tailwind `1 = 4px`). No arbitrary px except the type scale. | |
| R7 | **Every interactive element has a visible `focus-visible` ring** and keyboard path. | |
| R8 | **Never convey state by colour alone** (errors get text/icon, required fields get `*`). | |
| R9 | **No `!important`, no per-page `.page-gray-*`/`.products-font` helper classes.** Use section tokens and `font-*` utilities. | |
| R10 | Text on gold is always `text-primary-foreground` (`#212121`), never white. | |

## 1. Colour tokens

All colours are CSS variables in `src/globals.css` and exposed through Tailwind. Components reference **utility names only**.

### 1.1 Brand & CTA

| Utility | Var | Value | Use |
|---------|-----|-------|-----|
| `bg-primary` / `text-primary` | `--primary` | `#f5c615` (Dana gold) | Accent: first-letter highlight, active nav item, breadcrumb current, badges, links on dark, icons in footer |
| `text-primary-foreground` | `--primary-foreground` | `#212121` | Text/icons on gold |
| `bg-primary-hover` | `--brand-600` | `#e6b800` | Hover of gold fill |
| `bg-cta` / `text-cta-foreground` | `--cta` / `--cta-foreground` | `#212121` / `#ffffff` | **Primary action button** (Continue, Submit, Proceed to checkout, Add to cart) |
| `bg-cta-hover` | `--cta-hover` | `#000000` | Hover of CTA |

Gold is the *only* accent. Blue (`bg-blue-600`) price chips and gradient titles (`primitives.ts` `violet/pink/cyan…`) are drift — remove.

### 1.2 Surfaces (dark sections)

| Utility | Var | Value | Use |
|---------|-----|-------|-----|
| `bg-dana-darker` | `--dana-darker` | `#141414` | Category nav bar, deepest sections |
| `bg-dana-dark` | `--dana-dark` | `#212121` | Top bar, header, footer, hero, newsletter |
| `bg-dana-gray` | `--dana-gray` | `#333333` | Inputs on dark (newsletter), hover rows on dark |
| `text-dana-on-dark` | `--dana-on-dark` | `#e5e5e5` | Body text on dark |
| `text-dana-on-dark-muted` | `--dana-on-dark-muted` | `#9a9a9a` | Menu sub-items, captions on dark |

Replace `#1e1e1e`, `#1a1a1a`, `#333`, `.page-gray-600/800/900/950` with the four dark tokens above (`darker`, `dark`, `gray`; the `#1e1e1e`/`#1a1a1a` cases collapse into `dark`).

### 1.3 Surfaces (light sections)

| Utility | Var | Value | Use |
|---------|-----|-------|-----|
| `bg-background` | `--background` | `#ffffff` | Page, cards, popovers, dropdown panels |
| `bg-breadcrumb` | `--dana-light-gray` | `#ededed` | Breadcrumb strip, light page bands |
| `bg-muted` | `--muted` | `oklch(0.97 0 0)` | Table header, subtle fills |
| `border-border` | `--border` | `#e5e5e5` | Default 1px divider (section-title underline, totals rows) |
| `border-input` | `--input` | `#9a9a9a` | **Form-field border** (visible grey, as in mockup) |
| `border-cta` | `--cta` | `#212121` | Emphasised boxes (order summary frame) |

### 1.4 Text

| Utility | Value | Use |
|---------|-------|-----|
| `text-foreground` | `#212121` | Headings, body on light |
| `text-muted-foreground` | `#6b6b6b` (≥ 4.5:1 on white) | Descriptions, helper text, placeholders |
| `text-primary` on dark only | `#f5c615` | Links/accents on dark. On white use `text-foreground underline`; gold text on white fails contrast (except large headings first-letter) |

### 1.5 Status

| Utility | Value | Use |
|---------|-------|-----|
| `text-destructive` / `bg-destructive` | `#d9232d` | Errors, cart-count badge, sale price |
| `text-success` | `#1f9d55` | Success states |
| `text-warning` | `#b7791f` | Warnings |

Sale price: `text-destructive` for the current price, `text-muted-foreground line-through` for the old one (as in the mega-menu product card).

## 2. Typography

| Role | Family | Token |
|------|--------|-------|
| Headings, nav, buttons, field labels, uppercase UI | **Montserrat** (600/700/800) | `font-heading` |
| Body, descriptions, prices, footer copy | **Lato** (400/700) | `font-sans` |

`--font-sans` → Lato, `--font-heading` → Montserrat. Remove Inter from layout and `--font-inter`. Lato has no 500/600: use `font-normal` or `font-bold`.

### 2.1 Scale

| Token | Size / line-height | Use |
|-------|--------------------|-----|
| `text-xs` | 12 / 18 | Footer legal, captions, top bar |
| `text-sm` | 14 / 22 | Body default, form labels, nav, footer links |
| `text-base` | 16 / 24 | Product descriptions, inputs (≥16px on mobile to prevent iOS zoom) |
| `text-lg` | 18 / 28 | Card titles |
| `text-2xl` | 24 / 32 | Section titles (“Billing Info”, “Your order”) |
| `text-4xl` | 36 / 40 | Hero subtitle |
| `text-6xl` | 60 / 1 | Hero title (“SMART PHONE”) — `font-heading font-extrabold uppercase` |

Remove the custom `fontSize` overrides in `tailwind.config.js` that shrink `text-base` to 14px; Tailwind defaults apply, `text-sm` is the body default (`body { @apply text-sm }`).

### 2.2 Text styles

| Style | Classes |
|-------|---------|
| **Section title** (`FancyTitle`) | `font-heading text-2xl font-bold` — first letter `text-primary`, followed by `border-b border-border pb-4 mb-6` underline |
| **Nav item** | `font-heading text-sm font-bold uppercase tracking-wide`; active `text-primary` |
| **Field label** (static) | `font-heading text-xs font-semibold uppercase tracking-wide text-foreground`; required adds ` *` |
| **Button label** | `font-heading text-sm font-bold uppercase tracking-wide` |
| **Total row** | `font-heading text-lg font-bold uppercase` |
| **Body** | `font-sans text-sm text-foreground` |
| **Helper** | `font-sans text-sm text-muted-foreground` |
| **Link in body** | `text-foreground underline underline-offset-4 hover:text-primary` |

## 3. Radius

One variable drives the scale: `--radius: 0` for forms/surfaces, plus the pill.

| Token | Value | Elements |
|-------|-------|----------|
| `rounded-none` | 0 | **Inputs, selects, textareas, cards, order summary, checkout CTA box, tables, mega-menu panels, popovers, dialogs** |
| `rounded-sm` | 2px | Checkbox, small chips, tooltips |
| `rounded-full` | 9999px | **Pill CTA** (`Button size="pill"`), cart count badge, circular icon buttons, radio dot, social icons, search bar in header |

Not allowed: `rounded`, `rounded-md`, `rounded-lg`, `rounded-xl`. Existing usages (≈100) migrate as: inputs/cards → `rounded-none`; image thumbnails → `rounded-none`; floating chips → `rounded-sm`.

Implemented in `src/globals.css` `@theme inline` (`--radius-md/lg/xl/2xl: 0`, `--radius-sm: 2px`): forbidden steps compile to square. Tailwind v4 reads tokens from CSS; `tailwind.config.js` is **not loaded** (no `@config`) and is legacy.

## 4. Spacing, layout, elevation

- Container: `max-w-[1200px] mx-auto px-4 md:px-6`. Content gutter between columns: `gap-8`; form grid `grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6`.
- Section vertical rhythm: `py-12` content, `py-8` footer/newsletter blocks.
- Header: top bar `h-10` (`bg-dana-dark`, `text-xs`), main bar `h-20`, category bar `h-12` (`bg-dana-darker`).
- Elevation (only two): `shadow-popover` = `0 8px 24px rgba(0,0,0,.25)` for cart/login/mega-menu panels; `shadow-none` everywhere else. No `shadow`, `shadow-sm` on buttons.
- Borders are 1px (`border`); `border-2` is only used for the focus state of fields and the order summary frame.

## 5. Components

Source of truth lives in `src/components/ui/`. Each component below must be the only implementation.

### 5.1 Button (`ui/button.tsx`)

| Variant | Look | Use |
|---------|------|-----|
| `default` (**CTA**) | `bg-cta text-cta-foreground hover:bg-cta-hover` | All primary actions |
| `gold` | `bg-primary text-primary-foreground hover:bg-primary-hover` | Accent action on dark (cart icon button in hero, subscribe) |
| `outline` | `border border-cta bg-transparent text-foreground hover:bg-cta hover:text-cta-foreground` | Secondary (“View cart”) |
| `outline-dark` | `border border-white text-white hover:bg-white hover:text-dana-dark` | Secondary on dark (“View detail”, “Buy now” in hero) |
| `ghost` / `link` | text-only | Tertiary, inline |
| `destructive` | `bg-destructive text-white` | Delete/remove |

| Size | Spec |
|------|------|
| `default` | `h-10 px-6` `rounded-none` |
| `sm` | `h-8 px-4 text-xs` |
| `lg` | `h-12 px-8` — **full-width checkout CTA** (“Proceed to checkout”), `rounded-none`, `w-full` |
| `pill` | `h-12 px-10 rounded-full` — Continue / Submit / Login / Register |
| `icon` | `size-10`, `rounded-full` on dark bars |

States: hover per table; `focus-visible:ring-2 ring-primary ring-offset-2` (ring-offset-dana-dark on dark); `disabled:opacity-50 disabled:pointer-events-none`; loading shows spinner left of label and sets `aria-busy`. Remove the `rounded` prop; use `size="pill"`.

### 5.2 Input / Select / Textarea (`ui/input.tsx`, `select.tsx`, `textarea.tsx`)

Light context (default):

```
h-12 w-full rounded-none border border-input bg-background px-3 text-base text-foreground
placeholder:text-muted-foreground
hover:border-foreground
focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 outline-none
disabled:bg-muted disabled:opacity-60
aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/30
```

Dark context (`variant="dark"`, newsletter / header search): `bg-dana-gray border-transparent text-dana-on-dark placeholder:text-dana-on-dark-muted focus-visible:border-primary`.

Remove: the `.input[type=text]` global rule, the `default` variant that sets `text-black` on `bg-transparent`, `border-2`, `bg-gray-800`, and `transition-all duration-300`.

Static-label forms (checkout, mirroring the mockup): label above the field (`mb-2`), two-column grid, `*` for required, error text below (`mt-1 text-sm text-destructive`, with `role="alert"` and `aria-describedby`).

### 5.3 Floating-label input (`ui/floating-label-input.tsx`)

Use for compact forms (login popover, register, newsletter, account). **Not** mixed with static labels in the same form.

- Wrapper `relative`; field is `Input` with `peer`, `placeholder=" "` (single space; label floats via `peer-placeholder-shown`, so the field’s real placeholder is not used).
- Label: `absolute left-3 top-1/2 -translate-y-1/2 px-1 text-base text-muted-foreground bg-background pointer-events-none origin-left transition-[transform,color] duration-150`.
- Floated (focused **or** has value): `-translate-y-[1.6rem] scale-75`, colour `text-foreground`; on focus only the field border turns gold, the label stays `text-foreground`.
- Label background must match the surface (`bg-background` on white; `bg-dana-gray` via `variant="dark"`), otherwise the notch looks wrong.
- Error: border + label `text-destructive`, helper below.
- Leading/trailing icon slot: `size-4 text-muted-foreground`, trailing is a real `<button type="button" aria-label>`.
- Replace `text-gray-500`, `bg-background dark:bg-background`, `rtl:peer-focus…` leftovers; no `dark:` variants (storefront dark sections use `variant="dark"`).

### 5.4 Checkbox (`ui/checkbox.tsx`)

- Box: `size-4 rounded-sm border border-foreground bg-background`; on dark `border-white bg-transparent`.
- Checked: `bg-cta border-cta text-cta-foreground` (black box, white tick, as in “Ship to different address”). On dark backgrounds checked is `bg-primary border-primary text-primary-foreground`.
- Tick icon `size-3`, `strokeWidth 3`.
- Focus: `focus-visible:ring-2 ring-primary ring-offset-2`. Disabled `opacity-50`.
- Always rendered with a `Label` (`text-sm`, `gap-2`, whole label clickable); touch target ≥ 24px via label padding.
- Remove `shadow`, `border-primary` (gold border on white is invisible), `h-4 w-4` duplicates of `size-4`.

### 5.5 Radio (`ui/radio-group.tsx` — new, replaces ad-hoc radios)

- Outer `size-4 rounded-full border border-foreground`; checked shows inner `size-2 rounded-full bg-foreground` (matches the payment-method list in the mockup).
- Label `font-heading text-sm uppercase`; optional description under it `text-sm text-muted-foreground pl-6 mt-2`, visible only for the selected option.
- Group spacing `space-y-4`.

### 5.6 Section title (`fancy-title.tsx`)

First character `text-primary`, rest `text-foreground`, `font-heading text-2xl font-bold`, followed by `border-b border-border mb-6 pb-4`. Used for “Billing Info”, “Your order”, product-section headings. Remove `primitives.ts` gradient titles.

### 5.7 Order summary box

`border-2 border-cta bg-background p-6 rounded-none`. Rows: `flex justify-between py-2 border-b border-border text-sm`; total row `font-heading text-lg font-bold uppercase` with no bottom border. Payment options below, then the full-width `lg` CTA outside the box.

### 5.8 Header / navigation

- Top bar: `bg-dana-dark text-dana-on-dark text-xs h-10`; icon + text pairs, icons `size-3.5 text-dana-on-dark`.
- Main bar: logo left, nav `font-heading text-sm font-bold uppercase text-white hover:text-primary`, search = white pill (`rounded-full bg-background h-10`) with category select + keyword input + search icon.
- Category bar: `bg-dana-darker h-12`, same nav style, active `text-primary`; right side icon buttons (compare, wishlist, cart) `size-5 text-white`, **cart count badge** `size-5 rounded-full bg-destructive text-white text-xs`.
- Mega-menu / cart popover / login popover: `bg-dana-dark` (mega-menu) or `bg-background` (cart, login) + `shadow-popover rounded-none`; sub-items `text-dana-on-dark-muted hover:text-primary`, active item `text-primary` with leading gold dash.
- Breadcrumb: `bg-breadcrumb`, `text-sm`; current page `text-foreground font-bold` (gold fails contrast on `#ededed`), links `hover:text-primary-foreground hover:underline`.

### 5.9 Footer & newsletter

- Newsletter strip: `bg-dana-darker py-6`; text `text-sm uppercase` with “SIGN UP” `text-primary underline`; email field `variant="dark"` with gold send icon button.
- Footer: `bg-dana-dark text-dana-on-dark`; column headings `font-heading text-base font-bold uppercase text-white`; links `text-sm text-dana-on-dark hover:text-primary`, active `text-primary`; contact icons `text-primary`.
- Social icons: `size-8 rounded-full bg-white text-dana-dark hover:bg-primary`.
- Legal row: `text-xs uppercase`.

### 5.10 Cards, badges, dialogs

- Product card: `bg-background rounded-none`, no border by default, `hover:shadow-popover`; title `text-lg font-heading`, price `font-bold`, sale price `text-destructive`.
- Badge: `rounded-sm px-2 py-0.5 text-xs font-bold uppercase`; variants `gold` (`bg-primary text-primary-foreground`), `dark` (`bg-cta text-cta-foreground`), `sale` (`bg-destructive text-white`).
- Dialog/Drawer: `bg-background rounded-none shadow-popover`, overlay `bg-black/60`, title as section title.

## 6. Interaction & motion

- Transitions: `transition-colors duration-150` for colour changes, `duration-200` for popover open (opacity + 4px translate). No `transition-all`, no `duration-300` on fields.
- Hover on dark surfaces turns text/icons gold; hover on light surfaces darkens (CTA → black) or underlines links.
- Honour `prefers-reduced-motion` (disable `animate-ripple`, slider auto-play).

## 7. Accessibility baseline

- Contrast ≥ 4.5:1 for text, ≥ 3:1 for UI borders. `border-input` (`#9a9a9a` on white) meets 3:1.
- Gold on white is **decorative only** (large heading initial); gold text is for dark backgrounds.
- Fields: programmatic `<label>`, `aria-invalid`, `aria-describedby`, required via `required` + visible `*`.
- Touch targets ≥ 40×40px (icon buttons `size-10`).
- Focus ring `ring-primary` with offset; never `outline-none` without a replacement.

## 8. Implementation plan (drift clean-up)

1. **Tokens**: add `--cta-hover`, `--dana-on-dark*`, `--success`, `--warning`, `--shadow-popover`; set `--radius: 0`; align `--input`, `--border`, `--muted-foreground`, `--destructive` with §1. Register them in `@theme inline` in `src/globals.css` (not `tailwind.config.js`, which v4 ignores). **Done.**
2. **Theme**: radius override (§3) and `--font-sans`=Lato, `--font-heading`=Montserrat in `globals.css`. **Done.** Unused `tailwind.config.js` deleted.
3. **Fonts**: drop Inter in `app/(frontend)/layout.tsx`; Lato weights 400/700, Montserrat 600/700/800. **Done.**
4. **Delete** from `globals.css`: `.input[type=text]`, `.page-gray-*`, `.footer-links`, `.breadcrumb-bg`, `.products-font`, `.products-tab` `!important`s — replace with tokens/utilities. **Done** (`.products-tab` kept; still used).**
5. **Components**: align `button`, `input`, `floating-label-input`, `checkbox`, `label`; add `radio-group`; delete `primitives.ts` gradients and blue price chip in `label.tsx`. **Done.**
6. **Sweep** (mechanical, one PR per area: header → footer → product → cart/checkout → account): **Done** via `scripts/laf-tokens.mjs --fix`.

| Find | Replace |
|------|---------|
| `bg-[#f5c615]`, `bg-yellow-400`, `text-yellow-500` | `bg-primary`, `text-primary` |
| `bg-[#212121]`, `bg-gray-800` | `bg-dana-dark` / `bg-cta` (surface vs. action) |
| `bg-[#141414]`, `bg-[#1e1e1e]`, `bg-[#1a1a1a]` | `bg-dana-darker` / `bg-dana-dark` |
| `bg-[#333]` | `bg-dana-gray` |
| `text-gray-500/400/600` on light | `text-muted-foreground` |
| `text-gray-800/900`, `text-[#212121]` | `text-foreground` |
| `border-gray-100/200`, `border-neutral-700` | `border-border` (light) / `border-dana-gray` (dark) |
| `bg-gray-50/100` | `bg-muted` |
| `bg-blue-600` | `bg-cta` or `bg-primary` per context |
| `rounded`, `rounded-md/lg/xl` | `rounded-none` / `rounded-sm` |

7. **Guard rails**: add an ESLint/CI grep check for R1, R2 and R4 (patterns in §0) so drift cannot return. **Done:** `pnpm lint:laf`.
