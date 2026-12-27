# BouldR status

Kept by the engineering manager.

## Current goal

None set.

**Current phase:** not set. Ask Wilson before starting work. The app phases are listed in `app/CLAUDE.md`.

## Done

- Squeeze app prototype in `app/` (see `app/design-directions.md`).
- Supabase tables and privacy rules with tests in `backend/`, not yet live.
- ML dataset scripts in `ml/`.

## In progress

Nothing.

## Blocked

### Known issues

The prototype went beyond phase 1.

- Auth is fake: nothing is checked or sent.
- Friends and their climbs are sample data.
- The app is not connected to Supabase.
- There are no blocking or reporting screens. Apple requires both for apps with user posts.
- `npm audit` in `app/` reports 7 warnings (5 moderate, 2 high), checked 27 December 2026. The high ones come through `react-native-svg`. `npm audit fix --force` would make breaking downgrades, so do not run it.

## Decisions needed from Wilson

- Which phase is current?

## Suggestions

None yet.
