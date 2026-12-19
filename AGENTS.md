# Repository Guidelines

## Local application

MemStack is a free React, TypeScript and Vite application for learning software development. Follow `docs/MIGRATION_LOCALE.md` and the current product, architecture and status guides in `docs/`. The browser runs the learning flow and stores a single profile per browser storage origin. Do not introduce account gates, payment checks, remote progress writes, analytics or cloud credentials into this application.

The historical connected release is preserved in Git at `6da3174` and the local reference `archive/pre-local-6da3174`. Its separate maintenance branch is `codex/cloud-maintenance`. Check the instructions and deployment records on that branch before any authorized server work. Existing account, organization, billing and access protections remain in force on deployed services. Never deploy, change billing or disable or remove cloud resources without separate explicit owner authorization. A frontend build does not change deployed infrastructure.

## Structure

- `src/main.tsx` mounts `LocalProgressProvider` and `LearningWorkspace`. Keep reusable UI in `src/components/`, shared types in `src/types/`, navigation in `src/navigation/` and global styles in `src/index.css`.
- `src/lesson/` handles lesson flow. `src/review/` schedules cards and builds queues. `src/journey/` handles learning paths. Preserve explicit `?start=lesson` and `?start=cards` actions, optional daily goals, voluntary batches of up to five due reviews and the distinction between new cards and reviews. Never advance future cards or automatically start another lesson.
- `src/progress/localLearning.ts` queues writes. `localDatabase.ts` checks the stored revision and commits each action atomically in IndexedDB. Acknowledge saves only after transaction completion. Preserve import compatibility, dates, preferences, attempts and drafts. Never silently replace a profile on a read error or merge different accounts. Use only synthetic fixtures in Git. Never commit personal exports, secrets or local environment files.
- Keep content static and versioned. Read `docs/content/WORKFLOW.md` before editing the lesson library in `src/data/catalog/`. Preserve stable IDs including historical Docker IDs, primary sources, inspection records and the curriculum in `docs/content/curriculum.json`. Read `docs/content/CHALLENGES.md` before changing challenge content.
- Public practice v5 uses 36 dossiers with five true/false statements each and a threshold of four correct answers. Use `src/challenges/localStatements.ts` and `localChallenge.ts`. Preserve historical versions and the attempt schema. Save the attempt before showing its correction. Keep attempts independent of lessons and reviews. Never import legacy private answer keys or execute learner code.
- `public/` contains static assets. `scripts/offline-build.ts` generates the production service worker from `src/pwa/worker.js` and the build output. Keep Cache Storage separate from IndexedDB. Only report offline readiness after verifying completeness. Avoid forced updates mid-session. Use `appHref` and `appAsset` for fragment routing and base-path compatibility.

## Build and verification

Use Node.js 24+ with npm. Run `npm ci` at the repository root, `npm run dev` for local development on port 3000, `npm test` for type-checked Node tests, `npm run build` for TypeScript checks and the static build, then `npm run preview` to serve the built site. No additional backend installation is needed for local learning.

Run the build for every code change and the tests for shared behavior, content, storage, offline and review changes. Keep tests beside the code, for example `src/review/schedule.test.ts`. Verify UI changes in a browser. Check service worker behavior on the built site in a secure context, using a dedicated test origin and synthetic data. Exercise cold offline reopening, uncached-by-navigation lessons and challenges, interrupted downloads and profile preservation on update. Distinguish automated tests, browser checks and actual deployment evidence.

Use two spaces in TypeScript, TSX, CSS and JSON. Follow the local style with single quotes, no semicolons and focused functional components. Use PascalCase for components and camelCase for functions and variables. Keep commit subjects short and imperative. Explain what changed, why and how it was verified in pull requests, with screenshots for UI changes and links to relevant issues.
