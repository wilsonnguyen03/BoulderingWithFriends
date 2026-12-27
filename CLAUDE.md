# BouldR: shared rules for every session

BouldR is a mobile bouldering app. Long-term goal: App Store release with a real user base. It is also the owner's flagship ML portfolio project, so the ML work must be fully explainable and defensible in interviews. Core flow: (1) users log climbs (gym, wall, colour, grade, attempts, sent or flashed, photo) and have a profile; (2) users share climbs (share-card images, then a feed of friends' climbs), similar to Hevy but with more personality: expressive design, interactive transitions, haptics; (3) later, the user photographs a wall, an on-device model segments every hold and volume, holds are grouped into routes by colour (classical CV on mask pixels), and the user taps holds to mark what they did or attempted; (4) possible v2: a beta-planning spike (not in scope now).

## Workstreams and ownership
- `ml/` belongs to ML sessions: dataset pipeline, training, evaluation, model export. See `ml/CLAUDE.md`.
- `app/` and `backend/` belong to app sessions (Expo + React Native + TypeScript, Supabase schema and migrations). See `app/CLAUDE.md`.
- Never edit another workstream's folder.
- The workstreams meet only through `MODEL_SPEC.md` (model inputs, outputs, file format).
- Shared files (`CLAUDE.md`, `decision.md`, `MODEL_SPEC.md`, `README.md`) are only changed when the user asks.

## Decisions
- Read `decision.md` before making design or architecture choices.
- Propose new decisions as text for the user to add. Do not edit `decision.md` directly.

## Safety
- Never touch `data/` or `.env`.
- Never commit secrets or API keys.
- Never commit or push unless the user asks.

## Team workflow
Applies when working as an agent team. Agent definitions are in `.claude/agents/`.

- Five roles: `eng-manager` (lead, the only one Wilson talks to, writes no feature code), `app-dev`, `backend-dev`, `ml-engineer`, `reviewer` (read-only).
- Folder ownership: `app-dev` owns `app/`, `backend-dev` owns `backend/`, `ml-engineer` owns `ml/`, `eng-manager` owns `docs/`. Teammates never edit the same files.
- Every task is reviewed before it is committed.
- Only the lead commits: reviewer-approved work, one commit per task, never on `main`. This is Wilson's standing request, so the lead does not need to ask each time.
- Nobody pushes.
- The lead asks Wilson before: ML decisions (splits, model choice, evaluation, data changes), new dependencies, changes to shared files, anything touching auth, user data or privacy, and anything outside the current phase.
- Progress and open questions are kept in `docs/STATUS.md`.

## Working style
- Work in small, reviewable steps. Plan first for anything touching more than a few files.
- Stop at the end of each phase and summarise.
- Windows + PowerShell. Run Python from the repo root with the `bouldr` conda env active.
