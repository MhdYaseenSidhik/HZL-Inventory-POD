# Continuous integration

The workflow below is meant to run on every pull request and every push to
`main`, doing what a reviewer would otherwise do by hand. Any failing step
fails the build.

**Status: staged, not active.** The connected GitHub token was refused when
writing under `.github/workflows/` (it lacks the `workflow` scope), so the file
is at `docs/ci/ci.yml`. To activate it, a maintainer runs:

```
git mv docs/ci/ci.yml .github/workflows/ci.yml
```

and commits that with an account or token that may edit workflows. Until then
the repository has no CI.

| Step | Command | Why |
|---|---|---|
| Install | `npm ci` | Exact versions from `package-lock.json`; fails if the lockfile and `package.json` disagree. |
| Type-check | `npx tsc --noEmit` | Also runs as the first half of `npm run build`. |
| Build | `PAGES_BASE=/HZL-Inventory-POD/ npm run build` | Same base path as the published site, so asset-path mistakes show up. |
| Test | `npm test` (`vitest run`) | Unit and component tests under jsdom. |
| Data | `jq empty public/data/*.json` | The dashboard reads only these files; a malformed one breaks every screen. |

The job runs on Node 20.19 and 22 (Vite 8 and jsdom 29 need at least 20.19), so a
pass is not specific to one machine.

## Run it locally

```
npm ci
npx tsc --noEmit
PAGES_BASE=/HZL-Inventory-POD/ npm run build
npm test
for f in public/data/*.json; do jq empty "$f" || echo "invalid: $f"; done
```

## Not covered

There is no lint step: the repository has no ESLint configuration or `lint`
script, and adding one is a separate change.
