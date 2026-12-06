# @pishop/headless

Shared, source-only workspace package (`packages/headless`). Consumed via `@pishop/headless/<primitive>`; Next must list it in `transpilePackages`. Any tenant/shop storefront can reuse it.

## Package rules
- No imports from app code (`@/...`); the package depends only on `react` and `@radix-ui/react-slot`.
- Data shapes are structural (`src/types.ts`): the storefront's own product model satisfies them without mapping.
- Behaviour that touches the host app (cart store, currency/i18n formatting) is injected via props, e.g. `AddToCart.Root addToCart/isLoading/error`, `ProductCard.Price format`.
- Typecheck: `pnpm --filter @pishop/headless typecheck`.

## Headless UI contract

`src/*` holds unstyled commerce primitives. Themes style them; they never fork behaviour.

## Rules
1. **No styling in primitives**: no Tailwind classes, no inline styles, no icons, no copy. Callers pass `className` and children.
2. **Compound components** (`Thing.Root`, `Thing.Part`) sharing state via context. Parts throw when used outside `Root`.
3. **`asChild`** (Radix `Slot`) on every part that renders an element, so a theme can swap the tag or component.
4. **State via data attributes**, e.g. `data-state="idle|pending|unavailable"`, `data-available`. Style with `data-[state=pending]:` variants.
5. **Accessibility lives in the primitive** (`aria-busy`, live regions, disabled handling).
6. **No side effects of presentation**: no toasts, routing or analytics inside primitives; expose callbacks (`onSuccess`, `onError`).
7. **Render props** for parts that need a framework component (e.g. `ProductCard.Image` → `next/image`).
8. Colors, radii and fonts come only from the CSS-variable tokens in the host app's `src/globals.css` (see `docs/design-system.md`; enforced by `bun run lint:laf`).

## Available primitives
| Primitive | Parts |
|---|---|
| `AddToCart` | `Root`, `Trigger`, `Status`, `useAddToCart()` |
| `ProductCard` | `Root`, `Image`, `Title`, `Description`, `Price`, `useProductCard()` |
| `QuantitySelector` | `Root` (controlled `value`/`onValueChange`, `min`, `max`), `Decrement`, `Increment`, `Value` |
| `VariantSelector` | `Root` (controlled `selection`/`onSelect`), `Groups`, `Group`, `Option` (`data-state="selected|available|unavailable"`) |
| `Rating` | `Root` (`value`, `max`, `label`), `Stars` (render prop with `full\|half\|empty` state) |
| `WishlistToggle` | single controlled button (`active`, `onActiveChange`; `aria-pressed`, `data-state`) |
| `SearchBox` | `Root` (controlled `value`/`onValueChange`, `onSearch`), `Input`, `Submit` |
| `CartLine` | `Root` (`item`, `onRemove`, `onQuantityChange`, `pending`), `Image`, `Title`, `Description`, `Price`, `Quantity`, `Remove`, `QuantityStep` |
| `CartSummary` | `Root` (`totals`), `Line` (`kind`, `always`), `Label`, `Value` (`fallback`) |
| `MegaMenu` | `Root` (`tree`, `maxVisible`, `maxColumns`), `Items`, `Overflow` (navigation logic only) |
| `FilterFacet` | `Root` (`facet`, controlled `selected`), `Label`, `Options`, `Clear` (no skin yet: storefront GraphQL has no facets) |
| `Gallery` | `Root` (controlled `index`/`onIndexChange`), `Main`, `Thumbnails` |

## Default-theme skins
- `src/components/cart/{modal,mobile-drawer}.tsx` use `CartLine`/`CartSummary`, bound to the store via `use-cart-line-actions.ts`; `src/components/mega-menu` uses `MegaMenu`.
- `src/components/cart/add-to-cart.tsx` wraps `AddToCart` and binds the zustand cart store.
- `ProductTile` in `src/components/products/product-grid.tsx` uses `ProductCard`.
- `src/components/product/{quantity-selector,variant-selector,gallery}.tsx` wrap their primitives; URL syncing stays in the skin, so primitives remain router-agnostic.

## Next primitives
Checkout form fields, PriceDisplay (compare-at/discount), Breadcrumb.
