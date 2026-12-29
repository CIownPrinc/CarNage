# CarNage

A demolition derby arena for the browser, inspired by the 2019 game Vehikill.io. Ram rivals with
your spiked bumper, earn coins, buy bigger vehicles. Play solo against bots or online with friends.

## Run it

Use Node.js 24 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:5173. `pnpm dev` starts two things: the web page (Vite, port 5173) and the
game server (port 8787) that online rooms run on. Solo play needs only the page.

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `pnpm dev`          | Web page and game server, both with live reload |
| `pnpm test`         | All tests                                       |
| `pnpm typecheck`    | TypeScript, strict                              |
| `pnpm lint`         | ESLint                                          |
| `pnpm format:check` | Verify formatting with Prettier                 |
| `pnpm build`        | Production build of the page into `dist/`       |
| `pnpm start`        | Game server only (reads `.env` if present)      |

GitHub Actions runs formatting, lint, type checking, tests, and a production build on pull
requests and pushes to `main`. Require the **Quality checks** status check before merging to a
protected `main` branch.

## Controls

| Keys              | Action           |
| ----------------- | ---------------- |
| W A S D or arrows | Drive            |
| Shift or Space    | Nitro            |
| 1 to 4            | Emotes           |
| M                 | Mute             |
| Esc               | Back to the menu |

## Playing online

- **Quick play** puts you in a public room with whoever else is looking, with bots in the spare
  seats.
- **Create a private room** gives you a five-character code to share. Bots are optional.
- A room holds eight vehicles and closes when its last player leaves.

## Putting it on the internet

One process serves both the page and the game connections:

```sh
pnpm build
# in .env (see .env.example):
#   HOST=0.0.0.0
#   STATIC_DIR=dist
#   ALLOWED_ORIGINS=https://your-address.example
pnpm start
```

Put it behind something that provides HTTPS (Caddy, nginx, or a host's load balancer), and set
`TRUST_PROXY=true` when you do. `ALLOWED_ORIGINS` must be the exact address players visit, or
their browsers will be refused.

## How it is built

- `src/match`, `src/combat`, `src/vehicles`, `src/arena`, `src/bots`: the game rules and physics
  (cannon-es). No screen, no network.
- `src/session`: rounds, map rotation, and players coming and going. `ArenaSession` is the whole
  game; it runs in the browser for solo play and on the server for online play.
- `src/server`: the game server. It owns every room's simulation; clients only send their
  controls and requests, and everything they send is validated (`src/net/protocol.ts`).
- `src/render`, `src/hud`, `src/audio`, `src/menu`: what you see and hear (Three.js, plain DOM,
  Web Audio).

## Security notes

- The server decides everything: positions, damage, coins, and what you can afford.
- Every message is checked against a schema, size-limited, and rate-limited.
- Only pages from `ALLOWED_ORIGINS` may connect. Connections are capped per address and overall.
- Private room codes come from a cryptographic random source, and repeated wrong guesses from
  one address are locked out for a minute.
- There are no accounts, passwords, or API keys. `.env` is ignored by git; `.env.example` holds
  no real values.
