# Multiplayer server

Chess Forge 6 uses a Cloudflare Worker and one SQLite-backed Durable Object per private room. The server validates chess moves, owns the clocks, retains the game and player keys across reconnects, and handles draw offers, resignation and rematches. The app polls the room roughly every second while the tab is visible.

## Free deployment

1. Create a free account at https://dash.cloudflare.com/sign-up and stay on Workers Free. SQLite Durable Objects are available on this plan, subject to daily quotas: https://developers.cloudflare.com/durable-objects/platform/pricing/.
2. In your local Chess Forge checkout, run `npm ci` and then `npx wrangler login`. Follow the browser prompt to authorize Wrangler for your account.
3. Run `npx wrangler deploy` from the repository root. If Cloudflare requests an account selection or a workers.dev subdomain, select your free account and follow the prompt to create a subdomain. Copy the HTTPS address displayed at the end of the deployment, for example `https://chess-forge-online.YOUR-SUBDOMAIN.workers.dev`.
4. Open the Chess Forge repository on GitHub, go to **Settings → Secrets and variables → Actions → Variables**, and create the repository variable `VITE_ONLINE_URL` with the deployed HTTPS address. The Pages workflow must pass this variable into its Vite build environment. Run the Pages workflow again to include the server address in the production build.
5. You can also enter the deployed address directly in the game's online setup screen. Invitations include the address of the server, so a friend can join even if their build lacks the variable.

The full client remains usable without the server for local play. Room membership is protected by independently generated random keys stored in each player's browser. A private room link permits one guest to join the host, so send it only to your intended opponent. Clearing the browser's site data loses the reconnect key.

## Local testing

Install dependencies with `npm ci`, then run `npx wrangler dev` from the project root and use its displayed localhost address. In a separate terminal, launch `npx vite --host localhost`. Open the app and enter the local Worker address (typically `http://localhost:8787`) in the online setup. Use separate browser profiles to play both sides. Server tests can also run without an external Cloudflare account with `node --test server/room.test.js`.
