# sql.js (SQLite as WebAssembly)

These files come from the npm package `sql.js` (SQLite 3.49.1 compiled to WebAssembly). They're copied from NetCraft's `assets/sqljs`.
`abd-artdb.js` uses them to open the art library database (`data/abd-art-web.sqlite`) in the page.

| File | Size | Use |
| --- | --- | --- |
| `sql-wasm.js` | 48 kB | The Emscripten loader |
| `sql-wasm.wasm` | 648 kB | SQLite (FTS3/FTS4 and JSON built in; no FTS5 or R*Tree) |

License: MIT. The text is in `LICENSE`.
