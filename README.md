# eq-content-engine

A headless EverQuest client in TypeScript, plus tools for adding LLM-written NPCs to your own server.

It speaks the Titanium-era network protocol to an [EQEmu](https://github.com/EQEmu/EQEmu) server, with no game client installed. You log in, pick a character, enter a zone, and see everything in it from a terminal.

![The Bazaar zone drawn as a 3D wireframe from its map file](docs/bazaar-3d.png)

*The Bazaar, drawn from its EQEmu map file. To look around yourself, open `bazaar-3d.html` in a browser.*

## What's in it

- **Roguelike client:** a full-screen ASCII view of the zone. You're the `@`, and NPCs get letters by type.
- **Text client:** the same connection as a line-by-line MUD, with `look`, `consider`, `nearby` and an ASCII `map`.
- **NPC generator:** describe an NPC in plain English and an LLM writes its stats, dialogue and Lua script. It can also spawn the NPC in your server's database.
- **Zone viewers:** 2D and 3D views built from EQEmu `.map` files.

## What works

This is a work in progress, so here's where it stands:

| | Status |
|---|---|
| Login, character list and entering a zone | Works |
| Live NPCs and players, with positions | Works |
| Moving around | Works in the roguelike client. The text client doesn't send movement yet. |
| Hailing NPCs | The roguelike client sends the hail, but the reply you see is simulated |
| Combat, spells and inventory | Not connected to the server yet |

## Before you start

You need:

- Node.js 18 or later
- An EQEmu server that accepts Titanium clients. I use [akk-stack](https://github.com/EQEmu/akk-stack) running locally in Docker.
- An account on that server with at least one character

```bash
git clone https://github.com/zmroth/eq-content-engine.git
cd eq-content-engine
npm ci
```

Some settings are still in the code, so change these to match your setup:

| Setting | Where | Default |
|---|---|---|
| Login server, username and password | `config`, at the top of `src/eq-roguelike.ts` and `src/mud-client.ts` | `127.0.0.1:5998`, `admin` / `admin` |
| Folder with your `.map` files | `MAPS_PATH` in `src/paths.ts` | `~/akk-stack/server/maps/legacy/base`. Without the files you get no walls. |

## Play

### Roguelike client

```bash
npm run roguelike
```

| Key | Action |
|---|---|
| `W` `A` `S` `D`, arrows or `H` `J` `K` `L` | Move (`Y` `U` `B` `N` for diagonals) |
| `Tab` | Next target |
| `C` | Consider your target |
| `Shift`+`H` | Hail |
| `X` | Look |
| `+` `-` | Zoom |
| `?` | Help |
| `Q` | Quit |

### Text client

```bash
npm run dev:mud
```

Type `play 1` to enter the world with your first character, then `help` for the full list of commands.

## Generate NPCs

The generator needs an [OpenRouter](https://openrouter.ai/) key and access to your server's database. Copy `.env.example` to `.env` and fill in these settings:

```env
OPENROUTER_API_KEY=your-key
OPENROUTER_MODEL=anthropic/claude-sonnet-5.6

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=eqemu
DB_PASSWORD=your-password
DB_NAME=peq
```

Then start it:

```bash
npm run dev
```

| Command | What it does |
|---|---|
| `generate <description>` | Write an NPC and print it. Nothing is saved. |
| `spawn <description> <zone> <x> <y> <z>` | Write an NPC and add it to the database at that spot |
| `zones` | List zones |
| `npcs <zone>` | List the NPCs in a zone |

For example:

```
eq> spawn A gnoll scout who patrols the hills qeynos 100 200 10
```

`spawn` writes straight to the database, so back it up first. The Lua script is only printed: save it to the path it shows you to give the NPC its dialogue.

## View zones

See a zone in 3D at http://localhost:3333. This also saves the page as `bazaar-3d.html`:

```bash
npm run viewer -- path/to/bazaar.map
```

Make a flat 2D page instead:

```bash
npm run viewer:2d -- path/to/bazaar.map bazaar.html
```

Or run a live map at http://localhost:8080. Keep the text client open next to it to see your position and nearby NPCs:

```bash
npm run map -- bazaar path/to/bazaar.map
```

## Use the client in your own code

`EQClient` is an event emitter, so you can build a bot or another interface on top of it:

```ts
import { EQClient } from './src/client/eq-client';

const client = new EQClient({
  loginHost: '127.0.0.1',
  loginPort: 5998,
  username: 'admin',
  password: 'admin',
});

client.on('serverList', () => client.selectServer(1));
client.on('characterList', (characters) => client.enterWorld(characters[0].name));
client.on('zoneEnter', (zone) => console.log('Entered', zone.longName));
client.on('spawn', (spawn) => console.log(spawn.name, spawn.x, spawn.y, spawn.z));

client.connect();
```

## Protocol notes

These took the longest to work out, so they may save you some time:

- **`LoginInfo` is 464 bytes.** Comments in the EQEmu source suggest 488. Send the wrong size and the world server ignores you.
- **ACKs and keepalives need a CRC too.** Without one, the zone server drops you after about 30 seconds.
- **Large packets arrive in fragments.** Only the first fragment carries the total size, so its data starts at offset 8. In the rest it starts at offset 4. The guild list alone is about 96 KB.
- **Reliable packets come in on four streams.** Handle `OP_Packet2` to `OP_Packet4` and their fragment versions as well as the first, or you'll miss data.

The code is in [`src/client/protocol/`](src/client/protocol), and [`docs/`](docs) has the EQEmu reference material I worked from.

## License

[MIT](LICENSE) for the code in this repo. The reference files in `docs/` come from the EQEmu project.

An unofficial fan project, not affiliated with or endorsed by the owners of EverQuest.
