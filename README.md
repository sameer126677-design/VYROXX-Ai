# VYROXX — The Ultimate AI Creation Workspace

VYROXX is a prompt-first AI animation studio. You describe a scene in natural
language, and VYROXX plans it, previews it as a live 2D/3D animation, lets you
refine it with follow-up instructions, and exports the result.

The scene planner talks to an OpenAI-compatible chat completions endpoint
(CodeCraft, Claude models). Everything after planning — layout, character rigs,
IK, physics, lighting, rendering — runs locally in the browser.

---

## What it does

- **Prompt → scene plan.** A natural-language prompt becomes a validated,
  schema-checked animation plan (scenes, elements, camera, lighting, weather,
  visual continuity bible).
- **Conversational refinement.** Follow-up prompts edit the existing plan
  instead of starting over. The character bible is preserved across edits.
- **2D and 3D rendering.** A 2D vector renderer and a Three.js 3D engine,
  routed automatically from the plan's `renderMode` and visual style.
- **Character engine.** Rigging, locomotion state machine, foot IK, full-body
  IK, balance recovery, ragdoll, combat, squad coordination, lip sync.
- **Export.** Canvas-based video export through `videoExporter.ts`.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, Tailwind CSS 4, `motion`, `lucide-react` |
| Build | Vite 8 (`@vitejs/plugin-react`) |
| Server | Express 4 (`server.ts`), TypeScript via `tsx` |
| 3D | Three.js |
| Validation | Zod 4 (`src/shared/sceneSchema.ts`) |
| Auth / data | Firebase (Auth + Firestore), `jose` for JWT verification |
| Language | TypeScript (strict null checks on) |

---

## Project layout

```
.
├── index.html
├── server.ts                  Express API + static/dev server
├── serverSecurity.ts          CSP, HSTS, CORS, schema validation
├── firestore.rules            Firestore security rules
├── firebase-blueprint.json    Firebase project blueprint
├── src/
│   ├── App.tsx                Application shell
│   ├── components/            Views and modals
│   ├── engine/                Animation engine (the core)
│   │   ├── capabilities/      Capability planning
│   │   ├── character/         Rig, IK, physics, combat, locomotion
│   │   ├── cinematic/         Lighting and environment direction
│   │   ├── imageGeneration/   FLUX image generation client
│   │   ├── three/             3D scene runtime and models
│   │   ├── visuals/           Procedural builders
│   │   ├── core/              Engine barrel exports
│   │   ├── safeRenderer.ts    Guarded render pipeline
│   │   └── videoExporter.ts   Canvas → video export
│   ├── lib/                   Firebase, API client, AI service
│   └── shared/                Scene schema, upload validation
├── public/assets/             Static assets
└── tests/                     Node test suites (tsx)
```

---

## Getting started

Requirements: Node.js 22+ and npm.

```bash
npm install
cp .env.example .env      # then fill in the values below
npm run dev               # http://localhost:3000
```

### Environment variables

Server-only secrets — never expose these to the client bundle and never prefix
them with `VITE_`.

| Variable | Purpose |
| --- | --- |
| `CODECRAFT_API_KEY` | Server-side key for `/api/ai/plan-scene` (CodeCraft, Claude models) |
| `APP_URL` | Canonical origin, used for CORS |
| `ALLOWED_ORIGINS` | Optional comma-separated extra trusted origins |
| `NODE_ENV` | `development` or `production`; controls CSP, HSTS and static serving |

Non-secret Firebase client configuration lives in `firebase-applet-config.json`
and is protected by Firestore security rules plus verified JWT authentication.

---

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Express server with Vite dev middleware |
| `npm run start` | Same as `dev` |
| `npm run build` | Production client build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm run lint:eslint` | ESLint, including Firebase rules plugin |
| `npm test` | Node test suites (see below) |
| `npm run clean` | Remove `dist/` and `server.js` |

---

## Tests

The suites are plain Node scripts run through `tsx` — no test framework, each
file prints `PASS`/`FAIL` lines and a summary.

```bash
npx tsx tests/generation-flow.test.ts      # schema, normalisation, AI chain
npx tsx tests/multi-style-platform.test.ts # renderer routing, uploads
npx tsx tests/security-audit.ts             # auth, CSP, upload hardening
npx tsx tests/three-3d-engine.test.ts       # 3D rig, camera, physics
npx tsx tests/live-e2e-verify.ts            # live API check (needs a real key)
```

`live-e2e-verify.ts` calls the real CodeCraft API and is not part of `npm test`.

---

## API

| Route | Purpose |
| --- | --- |
| `POST /api/ai/plan-scene` | Plan or edit a scene plan (requires Firebase bearer token) |
| `POST /api/assets/upload` | Upload a project asset (validated signature + size) |
| `POST /api/images/generate` | Cloudflare FLUX image generation |

All AI routes require a verified Firebase ID token; the server verifies JWTs
against Google's public keys and enforces the origin allow-list.

---

## Security notes

- Secrets stay server-side; the client bundle never receives provider keys.
- Uploads are validated by extension, MIME type and magic-byte signature.
- `firestore.rules` scopes every document to its owning user.
- Response headers (CSP, HSTS, frame options) are set in `serverSecurity.ts`.

---

## Contributing

1. Create a branch off `main`.
2. Keep `npm run lint` clean — CI runs it on every pull request and push.
3. Run `npm test` before opening a pull request.
4. Describe the change and any schema or behaviour impact in the PR body.
