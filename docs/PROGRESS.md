# BouldR progress

The history of what has been done, kept by the engineering manager and updated at the end of every session. Oldest session first in the log. For what is current and what is waiting on a decision, see [`STATUS.md`](STATUS.md).

- [Part 1: simple version](#part-1-simple-version)
- [Part 2: technical report](#part-2-technical-report)

---

# Part 1: simple version

## Where the project is (27 December 2026)

| Area | Now | Not yet |
|---|---|---|
| App | A working prototype that saves on the phone. It can be checked automatically and has an icon and build settings. | Never built for an iPhone. No real accounts, friends or online storage. |
| Backend | Database tables and privacy rules written and tested on the computer. | Not connected to a real Supabase project. |
| ML | The data has been counted and copies of the same photo grouped. A tool for comparing photo pairs is ready. | No model has been trained. |
| Release | A ten-step plan to the App Store, approved. Step 1 is partly done. | Steps 2 to 10. |

All of the agent team's work is on the branch `chore/release-hygiene`, which has not been merged into `main`. Earlier work is on `main`.

## What got done

### Before the agent team (August to 27 December)

- Set up the project and wrote the first decisions.
- Downloaded three sets of climbing photos and checked a sample by eye.
- Built the clickable app: logging climbs, a friends feed, a year recap and sign-up screens, saving on the phone.
- Wrote and tested the database tables and privacy rules.

### Session 1 (27 December): tidy up and restart

- Wrote the plan from today's prototype to an App Store release.
- Added automatic code checks and tests to the app.
- Looked into the security warnings in the app's packages. None could be fixed safely.
- Listed every training photo. There are 11,306 files but far fewer different photos, because many are flipped, rotated or recoloured copies.

### Session 2 (27 December): release preparation and duplicates

- Made the app icon and most of the settings needed to send it to TestFlight.
- Grouped copies of the same photo: about 2,168 different photos, going by filename.
- Made 50 pictures of photos with missing labels, for you to check.
- Built the tool where you say whether two photos match. It has not yet been tried by hand in a browser.
- Recorded your decisions.

### Session 3 (28 December): wrap up

- Added this progress file.

## Waiting on you

1. Say what "same wall" means, then label the 200 photo pairs.
2. Look at the 50 pictures and choose: keep, leave out or relabel.
3. Approve the next matching step, which downloads a model of about 88 MB.
4. Join the Apple Developer Program and choose a bundle identifier.
5. Before picking the final model: settle the Ultralytics licence question.

---

# Part 2: technical report

## Team

| Agent | Owns | Used so far |
|---|---|---|
| `eng-manager` | `docs/` | Planning, delegation, status, commits |
| `app-dev` | `app/` | Sessions 1 and 2 |
| `ml-engineer` | `ml/` | Sessions 1 and 2 |
| `reviewer` | nothing (read-only) | Every task before commit |
| `backend-dev` | `backend/` | Not started |

## Before the agent team

Taken from the git history on `main`, not reviewed by the team.

| Dates (2026) | Work |
|---|---|
| 8 August | Repository and README. |
| 7 to 11 October | ML folder structure, Roboflow download script, dataset check, `decision.md`. |
| 19 October | Visual audit of the datasets (D008) and a first start on the registry. |
| 19 December | Repository split into app and ML workstreams, design direction, Squeeze screens in Expo. |
| 20 December | Feed, recap, climb details, sign-up and log-in screens, offensive name blocking, saving on the phone, Supabase tables and privacy rules with tests. |
| 21 to 27 December | Supabase command line tool, example keys file, Expo patch updates, agent team set up. |

## Commits

The agent team's commits, all on `chore/release-hygiene`.

| Commit | Session | Content |
|---|---|---|
| `2c1f3be` | 1 | Release roadmap |
| `2b18e6d` | 1 | Image registry script |
| `a5cd199` | 1 | Lint and tests for the app |
| `9ac92df` | 2 | Decisions recorded, D009, README non-goals |
| `fb8c371` | 2 | Renderer for photos with no volume labels |
| `ec59a2c` | 2 | Non-UTF-8 label reporting, requirements |
| `a5fa276` | 2 | Release preparation, checklist |
| `d63c7b0` | 2 | Duplicate grouping by filename |
| `2f33b97` | 2 | Pair-labelling tool |

## Session 3 (28 December)

- `eng-manager` added this file (`266f4f4`), reviewed by `reviewer`. No code changed.
- Wilson asked for the branch to be pushed at the end of the session. Pushing is blocked for Claude in this project, so Wilson runs it.

## app-dev

### npm audit (session 1, no files changed)

- 7 warnings (5 moderate, 2 high) from 11 advisories in two chains: `react-native-svg` > `css-select` > `css-what`, `domutils`; and `expo` > `@expo/fingerprint` > `minimatch`.
- No non-breaking fix. `npm audit fix --force` would downgrade `expo` and `react-native-svg` by major versions.
- None of the vulnerable code was in the exported iOS or Android bundles. `reviewer` did not repeat the export.
- `overrides` would be possible but are untested and outside the supported ranges. Accepted for now.

### Lint and tests (session 1)

- Added ESLint 9 with `eslint-config-expo`, Jest with `jest-expo`, and `@types/jest`. All MIT. `@react-native/jest-preset` came in as a required peer.
- `npm run lint`: 0 errors, 2 deliberate warnings. `npm test`: 42 tests in 7 suites, covering logic in `app/src/data/` only.
- One lint error silenced with a stated reason in `store.tsx`, as restructuring the save effect would change behaviour.
- `tsconfig.json` needed `"types": ["jest"]`.
- Audit total rose to 28 (22 moderate, 6 high). The 21 extra are development tools only, accepted by Wilson.

### Release preparation (session 2)

- `app/eas.json`: production build and submit profiles, remote build numbers, `requireCommit: true`.
- Why `requireCommit`: without it, the root `data/` ignore rule would drop `app/src/data/` from the upload, and on Windows `app/.env.local` could be uploaded. The cost is that the whole committed repo goes to Expo and the tree must be clean. Wilson accepted this.
- `app/app.json`: icon, iPhone only, `usesNonExemptEncryption: false`, and the Save Image permission text.
- Icon: cast-in B, chosen from three options. PNG 1024x1024 with an SVG source.
- Bundle identifier left unset.

## ml-engineer

### Image registry (`ml/build_registry.py`)

| Source | Images | Holds | Volumes |
|---|---|---|---|
| pwals | 50 | 4,692 | 0 |
| korean | 7,482 | 370,686 | 29,514 |
| spraywall | 3,774 | 187,423 | 11,042 |
| Total | 11,306 | 562,801 | 40,556 |

One row per image: source, paths, size, object counts, problems and file fingerprints. Bad files are reported rather than dropped, including label files that are not UTF-8. The only problems in the real data are 3 lines in `pwals` that are boxes, not polygons.

### Findings about the data

- `korean` and `spraywall` contain augmented copies that were already in the uploaded datasets.
- 998 photos found only in `spraywall` have no volume labels on any copy. Some also have many unlabelled holds.
- Many photos with numbers as names look like product shots, not climbing walls. Not counted.

### Duplicate grouping (`ml/group_duplicates.py`)

- Removes Roboflow's `_<ext>.rf.<id>` ending and at most one leftover image extension, then groups by name.
- 2,168 groups: 1,049 with one image, 1,119 with more, the largest 23.
- 1,117 groups are shared by `korean` and `spraywall`, 1,001 are `spraywall` only, 50 `pwals` only, none `korean` only.
- No wrong merges in the generic-named groups that were viewed. Other groups were not all viewed.
- Misses renamed copies and different photos of the same wall.

### Review images (`ml/audit_no_volumes.py`)

Draws a seeded random 50 of the photos with no volume labels into `data/audit/spraywall_no_volumes/`.

### Pair labelling (`ml/make_pairs.py`, `ml/label_server.py`, `ml/label_page.html`)

- 200 pairs: 30 copies of one photo, 80 look-alikes (tiny greyscale thumbnails, including flips and quarter turns), 40 `spraywall` photos with nearby numbers, 50 random.
- The page hides how a pair was picked. Answers are appended to `ml/labels/pair_labels.csv`, and the latest answer counts.
- The server is reachable only from this computer and refuses other host names. The page has not been tried by hand in a real browser.
- Because the pairs are not a random sample of all pairs, precision measured on them is not precision across all pairs.

### Proposed matching stage (not implemented)

1. DINOv2 ViT-S/14 embeddings, including flipped and turned versions, to shortlist the closest 10 photos.
2. ORB keypoints and a homography to check each shortlisted pair, including mirrored.
3. Aligns almost everywhere: same photo. Matches in places: same wall.
4. Merge with filename groups. Same-photo links reduce the one-copy count. Same-wall links only control the split.

Weights are 88,283,115 bytes, Apache-2.0, with no new Python package. Matching could take up to about 2 hours (estimate). ORB was tried on one group only.

### Requirements

Added `roboflow`, `python-dotenv` and `opencv-python-headless`. `numpy` lowered from 2.4.6 to 2.3.5, because `roboflow` needs less than 2.4 and the environment already had 2.3.5. A new machine also needs the PyTorch `cu130` index URL, which the file does not say.

## eng-manager

- Wrote the roadmap and `docs/RELEASE_CHECKLIST.md`, and kept `docs/STATUS.md`.
- Added D009 to `decision.md` and updated the README non-goals, both at Wilson's request.

## reviewer: what review caught

- Privacy policy placed before the crash reporting service it depends on.
- Lint tools raising audit warnings without acceptance.
- Wording about D003 and about what green outlines mean that would have misled.
- The labelling server accepting any host name, which let another website read images and write labels.

## Not verified

- Nothing has run on a phone or simulator. No `eas` command or native iOS build.
- Apple's requirements in the roadmap have not been checked online. This is due before phase 3.
- Duplicate counts rest on filenames, with only samples checked by eye.

## Interview questions to be ready for

- Why will you build your own train and test split instead of using Roboflow's?
- How did you find the leakage, and why would an exact file match miss it?
- What can filename grouping miss, and how do you know it did not merge too much?
- Why hand-label pairs instead of guessing a cut-off, and why does the proposal keep half for checking?
- Why are flips a problem for keypoint matching?
