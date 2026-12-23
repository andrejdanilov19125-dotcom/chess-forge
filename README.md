# Chess Forge
React + Chessground + chess.js + Stockfish 19 Lite single-thread WASM. Run: npm ci && npm run build; serve dist with any static HTTP server. The game and analysis engine operate locally, with browser-local saves. Chessground and Stockfish are GPL-3.0; corresponding upstream sources: https://github.com/lichess-org/chessground (v9.2.1), https://github.com/nmrugg/stockfish.js (npm package stockfish@19.0.2). Cburnett chess pieces supplied by Chessground. This original interface is not affiliated with Chess.com.

## GitHub Pages
1. Create a public repository and push the contents of this folder to the main branch.
2. In Settings → Pages → Build and deployment, choose GitHub Actions.
3. In Actions run Deploy Chess Forge if it did not run automatically.

The Vite build uses a relative base so engine, avatars and scripts work within repository subpaths.
The distribution includes GPL-3.0 components; the full license is in LICENSE. Source links are listed above.

The two binary engine files are copied from the exact npm dependency during prebuild; they are not checked into Git. The source and licenses for that version are linked above.

## Поддержать проект / Support Chess Forge
[Поддержать Chess Forge на Boosty](https://boosty.to/chessforge) — добровольная поддержка разработки. Игра остаётся бесплатной.
