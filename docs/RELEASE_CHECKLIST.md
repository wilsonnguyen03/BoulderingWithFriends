# First TestFlight build: what Wilson does

Roadmap phase 1. None of these steps has been run yet, and no native iOS build has been made. PowerShell, from the repo root.

## Start now

1. Join the Apple Developer Program (paid yearly, approval can take days). Building for an iPhone and TestFlight wait for this.

## While waiting for Apple

2. Install the EAS command line tool (MIT licence, installed on your computer, not added to the project): `npm install -g eas-cli`
3. `cd app`
4. `eas login` (you already have an Expo account).
5. `eas init` creates the Expo project and writes its ids into `app.json`. Ask for that change to be reviewed and committed.
6. Choose the iOS bundle identifier. It is permanent once used with Apple. It goes in `app/app.json` as `expo.ios.bundleIdentifier` and must be committed before the first build. Ask for it to be added.
7. Search the App Store for "BouldR". This is only a first check: the name is not secured until step 10.

## First build, after approval

8. Accept any agreements shown in App Store Connect.
9. `git status` must be clean, including untracked files. Then `eas build --platform ios --profile production`. Sign in with your Apple ID and two-factor code, and let EAS create the distribution certificate and provisioning profile. Do not let EAS commit for you: if it edits `app.json` or `eas.json`, have that committed and run it again.

## TestFlight

10. `eas submit --platform ios --profile production --latest`. The first run creates the app in App Store Connect, which is when you find out whether the name "BouldR" is free.
11. App Store Connect, your app, TestFlight, Internal Testing: create a group and add yourself.
12. Install TestFlight on your iPhone, install BouldR, and try the recap share, including Save Image. The recap only appears after 5 climbs in the year, so log 5 climbs first.

## Good to know

- Builds are made from committed files only (`requireCommit` in `app/eas.json`). The whole committed repo goes to Expo's build servers, including `ml/`, `docs/` and `backend/`. Wilson accepted this.
- Without that setting, the root `.gitignore` entry `data/` would leave `app/src/data/` out of the upload, and on Windows `app/.env.local` could be uploaded.

## Problems in the prototype

Internal testing has no Apple review. These matter from external testing (phase 9).

- Sign-up and log-in are fake, and any password works. Tell testers not to type a real one.
- The Apple and Google buttons just continue, and "forgot password" sends nothing. Reviewers reject placeholder features.
- Friends and cheers are invented, and "Log in" copies sample climbs into your own wall.
- "Add a photo" adds a drawing, not a photo.
- No privacy policy, terms, account deletion, blocking or reporting (later roadmap phases).
- Layout at other window sizes, including iPad compatibility mode, is untested.
