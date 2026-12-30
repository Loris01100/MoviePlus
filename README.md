# MoviePlus

A personal streaming site: import films, then watch them on a PC, a phone or a TV.

## Run with Docker

Requires Docker Desktop.

```bash
cp .env.example .env
docker compose up -d --build
```

Then open <http://localhost:3000>. Films and posters are stored in `./media`, and the database in the `app-data` Docker volume.

## Add a first film

Until films can be imported, place one MP4 file (H.264 video, AAC audio) by hand at `media/films/1.mp4`, then reload the page.

To watch it on a phone connected to the same network, open `http://<PC-IP-address>:3000` and allow the port through the PC firewall.

## Develop

Requires Node.js 24.12 or later.

```bash
npm install
npm run dev:server   # API on http://localhost:3000
npm run dev:web      # interface on http://localhost:5173, in a second terminal
```

| Command | Purpose |
|---|---|
| `npm test` | Run the server tests |
| `npm run typecheck` | Check the types of both packages |
| `npm run build` | Build the interface into `web/dist` |

## Structure

- `server/`: Fastify server, run directly by Node.js without a build step
- `web/`: React + Vite interface
