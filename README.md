# UBO Pathfinder

A small browser tool to find **Ultimate Beneficial Owners (UBOs)** from corporate ownership structures.

All processing runs locally in your browser. Nothing is uploaded to a server.

**Live site:** https://icepaigez.github.io/ubo-pathfinder/

## Features

- Manual row-by-row ownership input
- CSV import/export
- JSON project save/load
- Multi-path ownership (sum all routes to the same person)
- 50% control rule on intermediate companies
- Circular ownership resolution via matrix solver (`(I - C)⁻¹`)
- Separate equity and voting % calculations
- Path breakdown with audit trail
- Auto-save to `localStorage`

## Quick start

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`).

## Run tests

```bash
npm test
```

## Build for production

```bash
npm run build
```

Output goes to `dist/`.

## Deploy to GitHub Pages

### One-time setup

1. Open https://github.com/icepaigez/ubo-pathfinder/settings/pages
2. **Build and deployment → Source:** Deploy from a branch
3. **Branch:** `gh-pages` / `/ (root)`
4. Save

The site will be at https://icepaigez.github.io/ubo-pathfinder/

### Ongoing deploys

- Pushes to `main` run `.github/workflows/deploy.yml` (test, build, publish `dist/` to `gh-pages`)
- Or deploy manually:

```bash
npm run deploy
```

## CSV format

```csv
owner_id,owner_name,owner_type,owned_id,owned_name,equity_pct,voting_pct
alice,Alice,person,target,Target Corp,15,15
alice,Alice,person,holdco,Holding Co,50,50
holdco,Holding Co,company,target,Target Corp,30,30
```

- `owner_type`: `person` or `company`
- `voting_pct` is optional (defaults to `equity_pct`)

## How the engine works

1. Start at the target company.
2. Walk backward through owners.
3. Multiply % along each branch.
4. Sum totals when the same person appears on multiple branches.
5. Resolve circular company rings with a matrix solver (`(I - C)⁻¹`), not by stopping at loops.
6. Flag anyone at or above the threshold (default 25%) on equity or voting.

## Sample scenario

Click **Load sample** in the app to load the Alice / Bob / Charlie example from the UBO rules discussion, then click **Calculate UBOs**.
