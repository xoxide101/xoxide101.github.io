# ABDGCraft ↔ ClipArtCraft: storing, finding and using what ABDGCraft makes

ABDGCraft is where borders and other pieces are **made and generated** (segments, corners, decorations, brushes, stamps,
shelves, walls, towns, books, packs). **ClipArtCraft is where they live** afterwards: every Craft app (PressCraft,
FlowCraft, NetCraft, LogoCraft, WordCraft, …) finds them there, even an app that has no idea how they were made.

```
 ABDGCraft (make, generate, edit)  ──⇪ Send──▶  ClipArtCraft (store, classify, search, sort)  ──▶  every Craft app
        ◀──⇩ From ClipArtCraft (tags, ★)──           │ recipe + seed kept with each item: open it again in ABDGCraft to change it
```

## 1. Storing: sending from ABDGCraft

Where: **Art library** (`abdcraft/artdb.html`).

| What | How |
|---|---|
| One item | Click it → side panel **⇪ Send to ClipArtCraft**, or right-click → **Send to ClipArtCraft** |
| Everything shown | Pick a tab / group / search, then **⇪ To ClipArtCraft** on the top bar (up to 1,000 at a time) |
| Pictures (the picture database) | The same buttons: each with its full record (group, subject, set, source, licence, your tags and ★) |
| Bring tags and ★ back | **⇩ From ClipArtCraft** |

- **Sent once, updated after.** Each item has a key (`segment:shelf-x3`, `corner:match-rules`, `mine:book-…`). Sending again
  updates the item already there; it is never copied.
- **Bought packs never go:** Procreate brushes (`brush:pc:…`, `stamp:pc:…`), stamps cut from them (`stamp:my_…`) and the floral
  border pack (`segment:floral-…`). The Library says how many were left out.
- The server is the one set in ABDGCraft’s ClipArtCraft connection (the ★ Repo settings); its key goes with each request.

### Favourites and lists

- **★ Favourite** any item (the ☆ icon on a tile, the side panel button, or right-click › Favourite). ★ only shows just those, on every tab.
- **Lists**: right-click › Add to list › pick one or **New list…** (for example *Etsy pack 3*, *Christmas borders*). ★ Favourites is the default list; an item can be in many lists.
- The **List** box on the top bar shows one list, every kind together (pictures, segments, corners, brushes…). What is shown is what gets exported: 📄 Sheet of what’s shown, and ⇪ To ClipArtCraft (pictures and parts in one go). Rename or remove a list from the same box (removing a list keeps the items).
- Lists live in this browser (localStorage `abdg-lists`). Sent items carry them: tag `★` for favourites, tag `list:<name>` per list, and `meta.abdgart.fav` / `meta.abdgart.lists`. In any app, search ClipArtCraft for `list:Etsy pack 3` to get that list back.

### What each item carries

| Field | Contents |
|---|---|
| `name`, `category`, `tags`, `description` | label, Library group, subject + group + part, the tip text |
| `svg` (+ `png`) | the SVG master (layers kept) and a 1600 px PNG made from it |
| `hash` | **SHA-256**: a book’s **fingerprint** (made when it was saved in My books, made again on every edit), else of the SVG master |
| `facets` (look-ups) | `app` abdgcraft · `part` · `art` · `set` · `subject` · `marks` · `size` · `stroke` (see below) |
| `meta.abdgart` | `key`, `kind`, `grp`, `label`, **`recipe`** (engine, seed, settings), `info` (the Library’s details), `marks`, `fingerprint` |

### The look-ups (facets)

| Look-up | Values from ABDGCraft |
|---|---|
| `part` | `segment`, `corner`, `brush`, `stamp`, `artwork` (books, packs), `decoration` |
| `subject` | `shelves`, `collector shelves`, `walls and masonry`, `homes and towns`, `sky and landscape`, `page dividers`, `borders`, `centre pieces`, `corners`, `brushes`, `stamps`, `books`, `my packs`, plus the picture subjects (`network hardware`, `desk objects`, `holidays`, …) |
| `art` | `svg-bw` (line art), `svg-colour`, `svg-picture` (paintings, photo books kept as SVG), `image` (PNG/JPG only) |
| `set` | the Library group (`Shelves (books and things)`, `Matching corners`, …) |
| `marks` | the corner marks on every preview: `seg`, `corner`, `deco`, `brush`, `stamp`, `math`, `master` |
| `size` | `s`, `m`, `l` (1/2/3, light/mid/heavy accents) where a piece has one |
| `stroke` | a brush’s name |

## 2. Finding: in ClipArtCraft and from any program

**In any Craft app’s Clip art window** (the shared picker, `clipart-picker.js`): search box, **All categories**, and, on a
server with look-ups, **Every part**, **Every subject** (each with its count) and **Sort** (Name A–Z / Z–A, Newest, Oldest,
By category, Largest first).

**From code (REST)**, on the clip-art server (`…/clipart-server.php`):

```
GET /api/items?q=brick&part=segment                   search words + a look-up
GET /api/items?part=segment,corner&subject=shelves     commas = any of these; several names = all of them
GET /api/items?app=abdgcraft&art=svg-bw&order=newest   just ABDGCraft line art, newest first
GET /api/items?hash=<sha256>                           the same picture or book, from any app
GET /api/items?order=category                          sorts: name-desc, newest, oldest, changed, category, size
GET /api/facets                                        every look-up value and how many items have it
GET /api/categories                                    the categories and their counts
```

Each item in the answer has `links` (`svg`, `png`, `thumb`), its `facets` and its `meta` (the ABDGCraft recipe).

## 3. Using: in another app

**With the picker** (every Craft app already has it):

```js
CraftClipartPicker.open({
  app: 'FlowCraft',
  part: 'corner',               // start narrowed (optional): part, subject, order
  subject: 'network hardware',
  order: 'newest',
  onPick: (p) => { /* p.svg (when the app takes SVG) or p.png: insert it */ },
});
```

- FlowCraft / NetCraft shapes: `part=decoration` + `subject=network hardware`.
- PressCraft page borders: `part=segment` and `part=corner` (`set` tells which belong together); dividers `subject=page dividers`.
- Writers (WordCraft and the editor): `part=artwork` or `decoration` for pictures, `part=segment` for rules between sections.

**Changing it later:** the item keeps `meta.abdgart.recipe` (engine, seed, settings). To make a new version, open ABDGCraft,
find the same key, change it, and send again: the item in ClipArtCraft is updated in place, and every app sees the new one.
Books: the fingerprint in `hash` / `meta.abdgart.fingerprint` is the same everywhere, so two copies are known to be one book.

## 4. Rules kept

- Bought packs, the user’s Etsy reference borders and test pictures are never sent (and never go in a repo or on github.io).
- Look-up values are cleaned on the server (`segments` → `segment`, `network` → `network hardware`, `1` → `s`).
- Every look-up lives in two small tables on the server (`facet`, `item_facet`): no text lists to filter on.
