# BouldR status

Kept by the engineering manager.

**At the end of every session:** add the session to [`PROGRESS.md`](PROGRESS.md), in both the simple version and the technical report (Wilson's request, 28 December 2026).

## Current goal

Move BouldR safely towards an App Store release: release foundations for the app, and deduplication for the ML pipeline.

**Current phase:** roadmap phase 1 (release foundations), with the ML pipeline alongside. Do not start phase 2 or anything with Supabase.

## Done

- Squeeze app prototype in `app/` (see `app/design-directions.md`).
- Supabase tables and privacy rules with tests in `backend/`, not yet live.
- ML dataset scripts in `ml/`.
- `ml/build_registry.py`: one row per image. 11,306 images: pwals 50, korean 7,482, spraywall 3,774. Output goes to `ml/experiments/registry/` (not committed).
- Linting and tests in `app/`: `npm run lint` (0 errors, 2 warnings left on purpose) and `npm test` (tests cover the logic in `src/data/` only, no screens or storage).
- Looked into the `npm audit` warnings in `app/`: none can be fixed without a breaking change (details under Known issues).
- 50 `spraywall` photos with no volume labels rendered to `data/audit/spraywall_no_volumes/` (`python ml/audit_no_volumes.py`), for Wilson to view.
- The registry reports a label file that is not UTF-8 instead of crashing, and `ml/requirements.txt` includes the download packages (`numpy` lowered to 2.3.5 to match the `bouldr` env, approved by Wilson). A new machine also needs the PyTorch `cu130` extra index URL for `torch`, which the file does not say.
- Release preparation in `app/`: `eas.json`, app icon (cast-in B, approved by Wilson), iPhone only, export compliance flag and the Save Image permission text. Wilson's steps for the first build are in `docs/RELEASE_CHECKLIST.md`. No EAS command or native build has been run.
- Duplicate grouping by filename (`python ml/group_duplicates.py`, after the registry): 11,306 images in 2,168 groups. Wilson approved also stripping a leftover `_jpg`/`_jpeg`/`_png`. No wrong merges seen in the groups with generic names; the others were not all viewed. Same-wall shots and renamed copies are not found by this.
- Labelling tool with 200 image pairs (`python ml/label_server.py`, then open http://127.0.0.1:8000). Pairs in `ml/labels/pairs.csv`; answers go to `ml/labels/pair_labels.csv`. Do not open `pairs.csv` before labelling, as it shows how each pair was picked.
- DINOv2 shortlist plus keypoint matching proposed, not implemented. No weights downloaded.

## In progress

- Roadmap phase 1: the first EAS build and TestFlight, which wait on Wilson.

## Blocked

- Any training split, until duplicates are grouped and the `spraywall` label decision is made.

### Known issues

The prototype went beyond phase 1.

- Auth is fake: nothing is checked or sent.
- Friends and their climbs are sample data.
- The app is not connected to Supabase.
- `korean` and `spraywall` already contain augmented copies. There are 11,306 files but, by original filename, only 2,168 distinct photos; D003's figure of roughly 10,000 was before deduplication. Not checked by image content, apart from a small sample.
- 998 photos found only in `spraywall` have no volume labels on any copy. A sample of 16 showed volumes unlabelled or labelled as holds; the rest are unchecked.
- Many photos with numbers as names look like product shots of holds lying flat, not climbing walls. Not counted.
- `pwals` has 3 label lines that are boxes, not polygons. The registry reports them and does not count them.
- There are no blocking or reporting screens. Apple requires both for apps with user posts.
- `npm audit` in `app/`, checked 27 December 2026:
  - App packages (`npm audit --omit=dev`): 7 (5 moderate, 2 high), from `react-native-svg` and `expo`. The vulnerable code was not in the exported iOS or Android bundles. Accepted for now; check again when either package releases. `overrides` are possible but untested and outside the ranges those packages ask for.
  - With the new lint and test tools: 28 (22 moderate, 6 high). The extra 21 are development tools only. Wilson accepted them on 27 December 2026; check again when Expo or Jest release. Any audit run in CI later should skip development packages.
  - Do not run `npm audit fix --force`: it makes breaking downgrades.
- `app/app.json` has no iOS bundle identifier yet.

## Decisions needed from Wilson

- Before labelling: confirm that "same wall" means different shots that share some of the same physical holds. The same gym with no shared holds is "different".
- Approve the DINOv2 and keypoint stage, including the weights download (ViT-S/14, about 88 MB, Apache-2.0) and how the cut-offs are checked: choose on half the labels, report precision and recall on the other half.
- The iOS bundle identifier. Wilson will decide later; the first build waits for it.
- Phase 1 also waits on Wilson joining the Apple Developer Program. He has an Expo account. Approval can take days, so join early.
- The `spraywall` photos with no volume labels: keep, leave out of the first baseline, or relabel. Waiting on Wilson looking through the 50 in `data/audit/spraywall_no_volumes/`. In them, a volume with no overlay is unlabelled, and a volume tinted green is labelled as a hold. A large green shape can also just be a large hold. Some photos also have many ordinary holds with no label (for example `31_0716.jpg`).
- Before choosing the production model: the AGPL licence. D002 notes Ultralytics is AGPL-3.0, so shipping its model means open-sourcing the app or buying a licence, and App Store compatibility needs checking.

## Decided (27 December 2026)

- The release roadmap below is approved as written. Version 1 has no wall scanning.
- Before phase 3 starts: check the Apple requirements (account deletion, blocking and reporting, privacy) against Apple's current guidelines online, and update the roadmap if needed.
- Duplicates: the recommended approach, in stages. Filename grouping first, then DINOv2 shortlist plus keypoint matching. Wilson hand-labels about 200 pairs to set the cut-offs.
- Training data: one copy per photo for the baseline. Validation is always one copy per photo.
- D009 (copies are grouped before any split) is in `decision.md`.

## Later experiments

- Train with all copies, grouped, and compare with the one-copy baseline.

## Suggestions

### Release roadmap (approved; phase 1 in progress)

Assumes iPhone first, and a first release without wall scanning. Apple's rules change, so each phase re-checks the current review guidelines before it starts.

| # | Phase | What happens | What is needed from Wilson |
|---|---|---|---|
| 1 | Release foundations | App icon, bundle identifier, `eas.json`, first EAS build, internal TestFlight of the on-device prototype. Early, so build and signing problems show up while the app is small. | Join the Apple Developer Program (paid yearly, approval can take days). An Expo account. An iPhone to test on. Choose the bundle identifier (hard to change later) and check the name "BouldR" is free. Approve the icon. |
| 2 | Supabase project | Create the project, apply the written migrations, check the privacy rules against the real service. | Create the project (Sydney region, cannot be changed later). Put the URL and publishable key in `app/.env.local`. Keep the secret key and database password to yourself. Approve applying the migrations. |
| 3 | Auth and account deletion | Email sign-up, log-in, reset, log-out, server-side name checks, in-app deletion of the account and its data. Built together: Apple requires deletion wherever accounts can be made. | Approve the auth and data handling. Choose an email sending service and, likely, a domain for it. Set a minimum age. |
| 4 | Sync | Guest climbs move into the account, offline changes upload. | Approve how conflicts between two phones are resolved. |
| 5 | Friends, blocking and reporting | Real follows, feed and cheers, shipped together with blocking, reporting and content filtering. Sample friends removed. People agree to the posting rules before their first post. | Decide who reads reports and how fast (Apple expects prompt action). A public contact address. |
| 6 | Photos | Private storage, location data removed before upload, photos covered by reporting and deletion. | Approve storage limits and cost. Decide how photos are moderated. |
| 7 | Testing and hardening | Real-device passes, accessibility, slow and no-signal cases, crash reporting, checks on every change. Tests are also added within each phase above. | Test at the gym. Approve a crash reporting service (it sees user data). |
| 8 | Privacy policy and legal | Privacy policy, terms with rules for posts, a link to the policy inside the app, support page, App Store privacy answers, dataset and font credits. Drafts start in phase 3 and must be final before outside testers. | Approve the wording (consider getting it checked). Somewhere public to host it. |
| 9 | External TestFlight | Beta with climbing friends. Apple reviews the first external build. Fix what they find. | Invite testers and gather feedback. |
| 10 | App Store submission | Screenshots, description, age rating, review notes and a demo account, submit, answer any rejection. | Approve the listing and press submit. Decide price (assumed free). |

Apple and Google sign-in can follow the first release. Apple's rules add conditions once a third-party sign-in is offered, so leaving both out keeps version 1 simpler.

Wall scanning is a separate track: ML pipeline now, then training and export, then the app phase with a stub model. Adding it to version 1 would put the whole ML plan in front of release. The AGPL licence decision (above) comes first. `MODEL_SPEC.md` is also still all TODOs.
