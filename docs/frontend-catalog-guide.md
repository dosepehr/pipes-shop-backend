# Frontend Catalog Integration Guide

This document describes how to integrate a frontend app with the shop's catalog API: **categories → products → brands → races → specs**. It covers every endpoint, exact request/response shapes, which endpoints are public vs admin-only, and how list/filter/search/order/pagination works on each resource.

For the general response envelope, error shapes, and status-code handling, see [frontend-error-handling-guide.md](./frontend-error-handling-guide.md) — this doc assumes you've already read that one. For auth/tokens, see [frontend-auth-guide.md](./frontend-auth-guide.md).

**One catalog-specific deviation from that general envelope**: on list endpoints, `data` is an object of the form `{ items: [...], meta: {...} }`, not a bare array with `meta` as a sibling of `data`. See [Response envelope for list endpoints](#response-envelope-for-list-endpoints) below.

## Base setup

- **Base URL path**: all endpoints below are relative to `/api/v1`. Example: `GET {BASE_URL}/api/v1/categories`.
- **Auth header for admin routes**: `Authorization: Bearer <accessToken>`, where the token belongs to a user with `role: "ADMIN"`. A valid token from a non-admin user gets `403 Forbidden`, not `401`.

## Data model

The catalog is a 5-level tree:

```
Category (self-referencing, unlimited depth via parentId)
 └─ Product (belongs to exactly one Category)
     └─ ProductBrand ("brand" — a brand as offered for that specific product)
         └─ ProductBrandRace ("race" — a variant/model line under that brand)
             └─ ProductSpec ("spec" — a sellable SKU: size + price + stock)
```

- A **Category** can have subcategories (`parentId`) and/or products directly attached, at any depth — there's no "leaf categories only" restriction.
- A **Product** belongs to exactly one category (`categoryId`), not many.
- A **ProductBrand** is scoped to one product — the same real-world brand name (e.g. "Rehau") needs a separate `ProductBrand` row under each product it's offered for. There is no shared/global brand table.
- A **ProductBrandRace** is scoped to one brand, and a **ProductSpec** is scoped to one race.

Every level extends the same base (`id`, `createdAt`, `updatedAt`, `deletedAt`, plus an audit trail of `createdBy`/`updatedBy`/`deletedBy`/`recoveredBy` — each `{ id, name }` or `null`). You'll see these fields on every object below; they're informational only, not something you need to send.

---

## Access summary — what's public vs admin-only

| Action | Categories | Products | Brands | Races | Specs |
|---|---|---|---|---|---|
| List / browse | **Public** | **Public** | **Public** | **Public** | **Public** |
| Get one | **Public** | **Public** | **Public** | **Public** | **Public** |
| Create | Admin | Admin | Admin | Admin | Admin |
| Update | Admin | Admin | Admin | Admin | Admin |
| Soft-delete | Admin | Admin | Admin | Admin | Admin |
| Recover | Admin | Admin | Admin | Admin | Admin |

**In short: every read (`GET`) is public and needs no token at all. Every write (`POST`/`PATCH`/`DELETE`) requires an admin bearer token.** This is true across all five resources — build your storefront browsing UI with zero auth, and gate any admin/CMS screens behind an admin-only route guard in your frontend that checks `role === "ADMIN"` from `/auth/me`.

Admin-gated calls return:
- `401` if there's no token / an invalid or expired token.
- `403` if the token is valid but the user's role isn't `ADMIN`.

---

## Listing, filtering, searching, ordering — how it works everywhere

All five `GET` list endpoints (`/categories`, `/products`, `/products/:productId/brands`, `/brands/:brandId/races`, `/races/:raceId/specs`) share the same query-parameter contract. Only the *set of allowed fields* differs per resource (tables below).

### Response envelope for list endpoints

Every list (`GET` collection) endpoint returns items and pagination info **nested together inside `data`** — not two sibling top-level keys. This is different from single-item endpoints, which just return the object directly in `data` (see [frontend-error-handling-guide.md](./frontend-error-handling-guide.md) for the general envelope).

```json
{
  "status": true,
  "data": {
    "items": [ { "id": 1, "name": "Copper Pipes", "...": "..." } ],
    "meta": {
      "total": 42,
      "page": 1,
      "limit": 10,
      "totalPages": 5,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

- The array of results is at **`data.items`**, not `data` directly. `data` itself is always an object on list endpoints, never a bare array.
- `data.meta` carries pagination info. Use `meta.hasNextPage`/`meta.hasPrevPage` to drive "load more" / pagination controls instead of computing them yourself from `total`/`limit`.
- This shape is consistent across all five resources' list endpoints (`/categories`, `/products`, `/products/:productId/brands`, `/brands/:brandId/races`, `/races/:raceId/specs`) — write one generic `{ items, meta }` type/parsing helper in your API client rather than one per resource.

### Pagination

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | integer ≥ 1 | `1` | |
| `limit` | integer, 1–100 | `10` | |

### Ordering — `?ordering=`

Comma-separated field names; prefix a field with `-` for descending. Example:
```
GET /products?ordering=-createdAt,name
```
sorts newest-first, then alphabetically by name within same-timestamp ties.

Passing a field not in that resource's allowed ordering list returns **`400 Bad Request`** with `message: "Invalid ordering field: '<field>'"` — validate against the tables below before building sort-dropdown UI, or just handle the 400.

### Search — `?search=`

A single free-text term, matched with case-insensitive partial match (`ILIKE %term%`) across that resource's searchable fields (OR'd together — a match in any one field qualifies). Example:
```
GET /categories?search=copper
```
No search operator syntax beyond a plain string — you can't scope search to one field via this param (use filtering for exact/targeted field matching instead).

### Filtering — `?<field>=value` or `?<field>[$op]=value`

Plain equality:
```
GET /products?categoryId=3
```

Operator form for ranges/comparisons — wrap the operator in brackets after the field name:

| Operator | Meaning | Example |
|---|---|---|
| `$eq` | equals (same as plain form) | `?price[$eq]=12.50` |
| `$ne` | not equal | `?categoryId[$ne]=3` |
| `$like` | substring match, case-sensitive | `?name[$like]=pipe` |
| `$ilike` | substring match, case-insensitive | `?name[$ilike]=PIPE` |
| `$gt` / `$gte` | greater than / or equal | `?price[$gte]=10` |
| `$lt` / `$lte` | less than / or equal | `?price[$lte]=100` |
| `$in` | one of a comma-separated list | `?categoryId[$in]=1,2,3` |
| `$between` | inclusive range, exactly 2 comma-separated values | `?createdAt[$between]=2026-01-01,2026-01-31` |

Combine `$gte`/`$lte` on the same field for a range:
```
GET /specs/../..?price[$gte]=10&price[$lte]=50
```
(as two separate bracketed params on the same field name — this works because each is parsed independently and AND'ed together).

**Nullable fields** (currently only `Category.parentId`) support a boolean presence filter instead of a value match:
```
GET /categories?parentId=true    // only categories that DO have a parent (subcategories, any parent)
GET /categories?parentId=false   // only root categories (no parent)
```
**This is the only thing `?parentId=` accepts.** Because `parentId` is registered as a nullable-presence filter, `?parentId=5` is **not** an exact match — it's silently ignored (any value other than the literal strings `true`/`false` is dropped, and the field is skipped rather than raising an error). To get the children of a specific category, use the dedicated **`?parentOf=`** param documented under Categories below instead.

**Date fields**: pass `YYYY-MM-DD` (interpreted as start/end of day in UTC depending on `$gte`/`$lte` position) or a full ISO datetime string.

**Soft-deleted records**: pass `?withDeleted=true` to include soft-deleted rows in a list response (normally excluded). Combine with `?deletedAt=true` to see *only* deleted rows (an admin "trash" view), since `deletedAt` is itself a nullable nullable-presence-filterable field.

Invalid filter values (e.g. a non-numeric value against a `number`-typed field) are silently ignored for that one field rather than erroring — the rest of the filter still applies. Don't rely on getting a 400 for a malformed filter value; validate on your end before sending if you need to surface an inline error.

### Allowed fields per resource

| Resource | Filterable | Orderable | Searchable |
|---|---|---|---|
| **Categories** | `name` (string), `slug` (string), `parentId` (nullable-presence only — `true`/`false`), plus the separate `parentOf` param (exact match, see below), `createdAt` (date) | `id`, `name`, `createdAt`, `updatedAt` | `name`, `slug`, `description` |
| **Products** | `name` (string), `slug` (string), `categoryId` (number), `createdAt` (date) | `id`, `name`, `createdAt`, `updatedAt` | `name`, `slug`, `description` |
| **Brands** | `name` (string), `productId` (number), `createdAt` (date) | `id`, `name`, `createdAt`, `updatedAt` | `name` |
| **Races** | `name` (string), `brandId` (number), `createdAt` (date) | `id`, `name`, `createdAt`, `updatedAt` | `name` |
| **Specs** | `size` (string), `price` (number), `stock` (number), `raceId` (number), `createdAt` (date) | `id`, `size`, `price`, `stock`, `createdAt`, `updatedAt` | `size` |

Note the **brands/races list endpoints already scope by parent via the URL path** (`/products/:productId/brands`, `/brands/:brandId/races`), not a query param — you don't (and can't) pass `?productId=` yourself on the brands list; the controller injects it from the path segment. Same for specs (`/races/:raceId/specs`).

---

## Categories

### `GET /categories` — Public
List categories. Supports pagination/filter/search/order per the tables above, plus one category-specific param:

| Param | Meaning |
|---|---|
| `parentOf` | Exact match — return only the direct children of this category id. |
| `parentId` | Presence-only — `true` (has any parent) / `false` (root categories). See the filtering section above for why this can't do exact-id matching. |

**Common patterns:**
- Root categories only: `GET /categories?parentId=false`
- Children of category 5: `GET /categories?parentOf=5`
- Full flat list for a client-side tree build: `GET /categories?limit=100` (raise `limit` as needed, max 100 per page — paginate if you have more)

**Response item shape:**
```json
{
  "id": 5,
  "createdAt": "2026-07-01T10:00:00.000Z",
  "updatedAt": "2026-07-01T10:00:00.000Z",
  "deletedAt": null,
  "recoveredAt": null,
  "createdBy": { "id": 1, "name": "admin" },
  "updatedBy": { "id": 1, "name": "admin" },
  "deletedBy": null,
  "recoveredBy": null,
  "name": "Copper Pipes",
  "slug": "copper-pipes",
  "description": "All copper piping products",
  "imageId": 12,
  "image": { "id": 12, "url": "/uploads/categories/8f0c...webp", "createdAt": "..." },
  "parentId": null,
  "parent": null
}
```
- `image` is `null` if no image was uploaded. When present, build the displayable URL as `{BASE_URL}${image.url}` (the `url` field is a server-relative path starting with `/uploads/...`, already static-served — no separate CDN/signing step).
- `parent` is included on the list endpoint's default relations; `children` and `products` are **not** included in the list response (to keep list payloads light) but **are** included on the single-item endpoint below.

### `GET /categories/:slug` — Public
Get one category by its slug (not by numeric id — there is no `GET /categories/:id`).

**Response** — same shape as above, plus:
```json
"children": [ { "id": 8, "name": "Copper Fittings", "slug": "copper-fittings", "...": "..." } ],
"products": [ { "id": 14, "name": "1/2\" Copper Pipe", "slug": "1-2-copper-pipe", "...": "..." } ]
```
Use this to render a category page with its subcategory tiles and directly-attached products in one call.

**Errors:** `404` if the slug doesn't exist (or belongs to a soft-deleted category).

### `POST /categories` — Admin only
`multipart/form-data` (not JSON) — because it accepts an optional image file.

**Form fields:**
| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string, ≤100 chars | Yes | |
| `slug` | string, ≤120 chars | No | Auto-generated from `name` (slugified) if omitted. Must be unique — send your own only if you need a specific URL slug different from the auto-slugified name. |
| `description` | string | No | |
| `parentId` | integer | No | Omit for a root category. Must reference an existing category. |
| `image` | file | No | Field name must be exactly `image`. Accepts `image/jpeg`, `image/png`, `image/webp`, max 5MB. Server converts it to `.webp` server-side regardless of upload format. |

**Response (201):** the created `Category`, same shape as the list item above.

**Errors:**
- `400` — validation failure (missing `name`, bad file type/size, etc.)
- `404` — `parentId` doesn't reference an existing category
- `409` — resolved slug already in use (either your explicit `slug` or the auto-generated one from `name` collided with an existing category)

### `PATCH /categories/:id` — Admin only
`multipart/form-data`, same fields as create, **all optional** — send only what's changing. Uses the numeric `id`, not the slug.

- Sending a new `image` file **replaces** the existing one; the old uploaded file is deleted server-side automatically (no orphaned files to clean up on your end).
- Sending `name` without `slug` **re-slugifies from the new name** (this changes the category's URL — if you're linking to categories by slug anywhere in a way that needs to survive a rename, be aware the slug will change unless you also explicitly pass the old `slug` value to keep it pinned).
- Omitting `image` entirely leaves the existing image untouched (there's no way to *remove* an image via this endpoint currently — only replace it).

**Response (200):** updated `Category`.

**Errors:** same as create (`400`, `404` for bad `parentId`, `409` for slug conflict), plus `404` if `:id` doesn't exist.

### `DELETE /categories/:id` — Admin only
Soft-delete. The category (and its `deletedAt` timestamp / `deletedBy`) is retained, just excluded from normal listing.

**Response (200):** the now-soft-deleted `Category` (with `deletedAt` populated).

**Note:** deleting a category does **not** cascade-delete its children or products at the application level in a soft-delete sense — check with your backend team on desired UX if a category with live children/products is deleted; the FK constraint is `CASCADE` at the DB level for **hard** deletes only (which this endpoint doesn't do).

### `PATCH /categories/:id/recover` — Admin only
Restores a soft-deleted category (clears `deletedAt`, sets `recoveredAt`/`recoveredBy`).

**Errors:** `404` (doesn't exist at all), `400` (exists but isn't currently deleted — nothing to recover).

---

## Products

### `GET /products` — Public
Same list contract as categories. Key filter: `?categoryId=5` to get all products in a category (note: `GET /categories/:slug` also returns a `products` array for products *directly* attached to that one category — use `/products?categoryId=` if you need pagination/sort/search over that set instead of the unpaginated array embedded in the category response).

**Response item shape:**
```json
{
  "id": 14,
  "createdAt": "...", "updatedAt": "...", "deletedAt": null, "recoveredAt": null,
  "createdBy": { "id": 1, "name": "admin" }, "updatedBy": "...", "deletedBy": null, "recoveredBy": null,
  "name": "1/2\" Copper Pipe",
  "slug": "1-2-copper-pipe",
  "description": "Durable half-inch copper pipe",
  "categoryId": 5,
  "category": { "id": 5, "name": "Copper Pipes", "slug": "copper-pipes", "...": "..." }
}
```
Note: the list endpoint does **not** include the `images` gallery or `brands` — fetch the single-item endpoint for those.

### `GET /products/:slug` — Public
**Response** — same as above, plus:
```json
"images": [
  { "id": 30, "productId": 14, "fileId": 40, "order": 0, "file": { "id": 40, "url": "/uploads/products/ab12...webp", "createdAt": "..." } },
  { "id": 31, "productId": 14, "fileId": 41, "order": 1, "file": { "id": 41, "url": "/uploads/products/cd34...webp", "createdAt": "..." } }
],
"brands": [ { "id": 3, "name": "Rehau", "productId": 14, "...": "..." } ]
```
- `images` is an ordered gallery — sort by `order` ascending for display order (already returned in that order, but don't assume the array order is guaranteed stable if you cache/merge results client-side; sort defensively by `order`).
- Build displayable image URLs the same way as categories: `{BASE_URL}${image.file.url}`.
- `brands` here is the flat list of brands for this product (no nested races/specs — fetch those via the brands/races endpoints below when the user drills in).

**Errors:** `404` if slug not found.

### `POST /products` — Admin only
`multipart/form-data`.

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string, ≤150 chars | Yes | |
| `slug` | string, ≤170 chars | No | Auto-generated from `name` if omitted |
| `description` | string | No | |
| `categoryId` | integer | Yes | Must reference an existing category |
| `images` | file[] | No | Field name must be exactly `images` (plural). Up to **10 files** per request. Same constraints as category image (jpeg/png/webp, 5MB each, converted to webp). |

**Response (201):** created `Product`. Note: uploaded images are attached asynchronously as part of the same request but the returned object is fetched fresh after — you'll get the full `images` array back with `file` populated, no separate call needed.

**Errors:** `400` (validation), `404` (`categoryId` doesn't exist), `409` (slug conflict).

### `PATCH /products/:id` — Admin only
`multipart/form-data`, all fields optional.

**Important — images on update are additive, not a replacement:** sending `images` in a `PATCH` **appends** new gallery entries after the existing ones (with `order` continuing from the current max), it does **not** replace the existing gallery. There is currently no endpoint to remove or reorder individual gallery images — only whole-product operations. If you need "replace all images" or "delete image #2" UX, that's not yet supported by this endpoint; flag this to your backend team if your admin UI needs it.

**Response (200):** updated `Product` (with fresh `images`/`category` relations loaded).

**Errors:** `400`, `404` (`:id` not found, or new `categoryId` doesn't exist), `409` (slug conflict).

### `DELETE /products/:id` / `PATCH /products/:id/recover` — Admin only
Same soft-delete/recover semantics as categories.

---

## Brands (`ProductBrand`)

Brands are always accessed nested under a product — there is no top-level `/brands` **list** route (only `/brands/:id` for a single brand by its own id, once you already have it from a product/list response).

### `GET /products/:productId/brands` — Public
List brands for one product. Pagination/filter/search/order per the tables above (note `productId` is fixed by the URL, not a query param).

**Response item shape:**
```json
{
  "id": 3,
  "createdAt": "...", "updatedAt": "...", "deletedAt": null, "recoveredAt": null,
  "createdBy": "...", "updatedBy": "...", "deletedBy": null, "recoveredBy": null,
  "name": "Rehau",
  "productId": 14
}
```

### `GET /brands/:id` — Public
Single brand by its own numeric id (not scoped by product in the URL, though the returned object still has `productId`).

**Response** — same shape as above, plus:
```json
"races": [ { "id": 9, "name": "Rautitan Stabil", "brandId": 3, "...": "..." } ]
```

**Errors:** `404`.

### `POST /products/:productId/brands` — Admin only
JSON body (no file upload for brands):
```json
{ "name": "Rehau" }
```
`name`: string, ≤100 chars, required. `productId` comes from the URL path, not the body.

**Response (201):** created `ProductBrand`.

**Errors:** `400` (validation), `404` (`:productId` doesn't exist).

### `PATCH /brands/:id` — Admin only
```json
{ "name": "Rehau Updated" }
```
**Response (200):** updated `ProductBrand`. **Errors:** `400`, `404`.

### `DELETE /brands/:id` / `PATCH /brands/:id/recover` — Admin only
Same soft-delete/recover pattern.

---

## Races (`ProductBrandRace`)

Same nesting pattern as brands, one level deeper — nested under a brand.

### `GET /brands/:brandId/races` — Public
List races for one brand.

**Response item shape:**
```json
{
  "id": 9,
  "createdAt": "...", "updatedAt": "...", "deletedAt": null, "recoveredAt": null,
  "createdBy": "...", "updatedBy": "...", "deletedBy": null, "recoveredBy": null,
  "name": "Rautitan Stabil",
  "brandId": 3
}
```

### `GET /races/:id` — Public
Single race by id, plus:
```json
"specs": [ { "id": 21, "size": "20mm", "price": "12.50", "stock": 100, "raceId": 9, "...": "..." } ]
```
**Errors:** `404`.

### `POST /brands/:brandId/races` — Admin only
```json
{ "name": "Rautitan Stabil" }
```
**Response (201):** created `ProductBrandRace`. **Errors:** `400`, `404` (`:brandId` doesn't exist).

### `PATCH /races/:id` — Admin only
```json
{ "name": "Rautitan Stabil RX" }
```
**Response (200):** updated race. **Errors:** `400`, `404`.

### `DELETE /races/:id` / `PATCH /races/:id/recover` — Admin only
Same pattern.

---

## Specs (`ProductSpec`)

The leaf level — a sellable SKU (size + price + stock), nested under a race.

### `GET /races/:raceId/specs` — Public
List specs for one race. This is the endpoint you'd typically call to populate a "choose size" selector with live prices/stock on a product page.

**Response item shape:**
```json
{
  "id": 21,
  "createdAt": "...", "updatedAt": "...", "deletedAt": null, "recoveredAt": null,
  "createdBy": "...", "updatedBy": "...", "deletedBy": null, "recoveredBy": null,
  "size": "20mm",
  "price": "12.50",
  "stock": 100,
  "raceId": 9
}
```
**`price` is returned as a string** (e.g. `"12.50"`), not a JSON number — this is standard TypeORM `decimal` column behavior (avoids float rounding on the wire). Parse it with `parseFloat`/a decimal library before doing arithmetic or formatting as currency; don't pass it directly into `.toFixed()` assuming it's already a number.

**Useful filters here:** `?price[$gte]=X&price[$lte]=Y` for a price-range facet, `?stock[$gt]=0` to only show in-stock sizes.

### `GET /specs/:id` — Public
Single spec by id (no nested children — this is the bottom of the tree).

**Errors:** `404`.

### `POST /races/:raceId/specs` — Admin only
```json
{ "size": "20mm", "price": 12.5, "stock": 100 }
```
- `size`: string, ≤50 chars, required.
- `price`: number, ≥0, max 2 decimal places, required. Send as a JSON number in the request (unlike the response, which comes back as a string).
- `stock`: integer, ≥0, required.

**Response (201):** created `ProductSpec`. **Errors:** `400`, `404` (`:raceId` doesn't exist).

### `PATCH /specs/:id` — Admin only
All fields optional — e.g. update just stock after a sale:
```json
{ "stock": 87 }
```
**Response (200):** updated spec. **Errors:** `400`, `404`.

### `DELETE /specs/:id` / `PATCH /specs/:id/recover` — Admin only
Same pattern.

---

## Building a product page — suggested call sequence

1. `GET /categories?parentId=false` → render top-level nav.
2. `GET /categories/:slug` → category landing page (subcategory tiles from `children`, product grid from `products`, or call `GET /products?categoryId=` separately if you need pagination over the product grid).
3. `GET /products/:slug` → product detail page: name/description/gallery (`images`, sorted by `order`) and the list of `brands`.
4. User picks a brand → `GET /products/:productId/brands` (or you already have it from step 3's `brands` array if you don't need pagination/search over brands) → then `GET /brands/:brandId/races` for that brand's variants.
5. User picks a race/variant → `GET /races/:raceId/specs` → render size options with live `price`/`stock`, letting the user pick a size to add to cart.

There is currently **no single "fully expanded" endpoint** that returns a product with its entire brand→race→spec tree in one call — each level is fetched on demand as the user drills down. If your UI needs the full tree upfront (e.g. for a comparison table), you'll need to sequence multiple calls (`Promise.all` over brands → races → specs) client-side; there's no batch/expand query param today.

## Endpoint reference (quick table)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/categories` | No | List/filter/search/sort categories |
| GET | `/categories/:slug` | No | One category + children + products |
| POST | `/categories` | Admin | Create (multipart, optional `image`) |
| PATCH | `/categories/:id` | Admin | Update (multipart, optional `image`) |
| DELETE | `/categories/:id` | Admin | Soft-delete |
| PATCH | `/categories/:id/recover` | Admin | Restore |
| GET | `/products` | No | List/filter/search/sort products |
| GET | `/products/:slug` | No | One product + images + brands |
| POST | `/products` | Admin | Create (multipart, optional `images[]`) |
| PATCH | `/products/:id` | Admin | Update (multipart, `images[]` appends) |
| DELETE | `/products/:id` | Admin | Soft-delete |
| PATCH | `/products/:id/recover` | Admin | Restore |
| GET | `/products/:productId/brands` | No | List brands for a product |
| GET | `/brands/:id` | No | One brand + races |
| POST | `/products/:productId/brands` | Admin | Create brand under product |
| PATCH | `/brands/:id` | Admin | Update brand |
| DELETE | `/brands/:id` | Admin | Soft-delete |
| PATCH | `/brands/:id/recover` | Admin | Restore |
| GET | `/brands/:brandId/races` | No | List races for a brand |
| GET | `/races/:id` | No | One race + specs |
| POST | `/brands/:brandId/races` | Admin | Create race under brand |
| PATCH | `/races/:id` | Admin | Update race |
| DELETE | `/races/:id` | Admin | Soft-delete |
| PATCH | `/races/:id/recover` | Admin | Restore |
| GET | `/races/:raceId/specs` | No | List specs for a race |
| GET | `/specs/:id` | No | One spec |
| POST | `/races/:raceId/specs` | Admin | Create spec under race |
| PATCH | `/specs/:id` | Admin | Update spec (e.g. stock) |
| DELETE | `/specs/:id` | Admin | Soft-delete |
| PATCH | `/specs/:id/recover` | Admin | Restore |

## Things this API does **not** support (design accordingly)

- No "full tree" expand endpoint — brand/race/spec levels are fetched independently per drill-down step.
- No image removal or reordering endpoint for product galleries — only append-on-update and whole-image-replace (categories only, single image).
- No many-to-many product↔category — a product belongs to exactly one category.
- No shared/global brand entity — brand names are duplicated per-product by design (a `ProductBrand` row exists once per product it's offered under).
- No cascading soft-delete UX guarantees — deleting a category/product/brand/race with live children doesn't automatically cascade the soft-delete to them.
