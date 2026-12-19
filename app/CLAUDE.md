# App workstream rules

Applies to `app/` and `backend/`. Shared rules are in the root `CLAUDE.md`. Check `decision.md` (repo root) before design or architecture choices, and propose new decisions as text rather than editing it.

## Stack
Expo, React Native, TypeScript, Expo Router, Reanimated and Gesture Handler for motion. Supabase is planned for auth, database and storage.

## Design process
- Read `app/DESIGN.md` and `app/references/` before any UI work.
- Use the expo, expo-animation and frontend-design skills.
- Before building UI, state the design direction: typography, palette, motion, signature interaction.

## Design rules
- No generic AI-looking UI: no system-font-only layouts, no purple gradients, no cookie-cutter cards.
- Motion uses springs and runs on the UI thread.
- Add haptics on key actions.
- Respect reduce-motion.

## Phases
Work one phase at a time and stop for review after each.
1. Design direction: 2 or 3 directions as static screens. The user picks one.
2. Skeleton: navigation, design tokens, one polished screen.
3. Climb logging, stored on device only.
4. Accounts and profiles (Supabase), including in-app account deletion (App Store requirement).
5. Sharing: share-card images first, then a friends feed.
6. Wall scanning UI against a stub model that follows `MODEL_SPEC.md`.

## Boundaries
- Stay within `app/` and `backend/`.
- Never import from or edit `ml/`. The model is only consumed through `MODEL_SPEC.md`.
