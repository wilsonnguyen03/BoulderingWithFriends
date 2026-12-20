# Supabase plan

Step 1 is built. The tables and rules for step 2 are written and tested on this computer. Nothing is connected to Supabase yet.

## What changes for people

- Climbs, gyms and profiles survive closing the app.
- Accounts are real, and the same wall shows up on a new phone.
- Friends see the climbs you share, and only those.
- Logging still works with no signal. Gyms are often basements.

## Two decisions

**1. The phone saves first, Supabase second (recommended).** Every climb is written on the phone straight away and uploaded when there is a connection. Guests use the same storage, and their climbs upload when they make an account. A small copy stays on the phone after uploading, so the wall still opens with no signal. Full-size photos can be removed from the app once they are uploaded. The alternative is to save straight to Supabase. That is less work, but logging would fail without signal and guests would need separate handling.

**2. Email accounts first, Apple and Google later (recommended).** Email works in Expo Go on both iPhone and Android. Apple sign-in can be tried in Expo Go on an iPhone, but releasing it needs an Apple Developer account. Google's native sign-in should need a development build, which I will confirm at that step. If we offer Google, Apple requires us to offer Apple sign-in too, so they arrive together. Until then their buttons would be hidden.

## Tables

| Table | Holds | Who can read it |
|---|---|---|
| `profiles` | name, username, hold colour and shape, bio | anyone signed in |
| `places` | your copy of a gym or crag and its ordered grades | you, plus anyone who can see a climb you logged there |
| `climbs` | everything a climb has now, including its own copy of the grade | you, plus your followers if it is shared |
| `follows` | who follows whom | the two people involved |
| `cheers` | one row per person, climb and cheer | anyone who can see the climb |
| `blocks` | who blocked whom | only the person who blocked |
| `reports` | reported climbs and people, with what was said at the time | nobody in the app |

- Every table has row level security on, so these rules hold even if someone talks to the database directly.
- Climb ids are made on the phone, so uploading the same climb twice cannot duplicate it.
- A block hides both people from each other everywhere and ends any following. The person blocked is never told.
- Places were going to be readable by anyone signed in. They are narrower now because people type the names, and "Mika's garage" is not for strangers. A shared gym list can be added later.
- Following needs no approval, so anyone signed in can follow you and see your shared climbs. You can remove or block a follower.
- `blocks` and `reports` are in from the start because Apple requires them for apps with user posts.

## Usernames

The app already blocks offensive and reserved names, but checks in an app can be bypassed. So the app will not be able to write names, usernames or bios directly. They go through one server function that repeats the same checks. The database makes usernames unique, whatever their capitals.

No word list catches everything, so reporting a person also covers their name.

## Order of work

Each step ends with something to try and review.

1. **Save on the phone (done).** Climbs, gyms and your profile survive a reload. No Supabase needed.
2. **Project and tables (written, not live).** The tables and rules above are in `supabase/migrations/`, with tests that one person cannot read or change another person's private climbs. Still to do: make the project and send them to it.
3. **Email accounts.** Sign up, log in, reset password, log out, and delete your account and everything in it.
4. **Upload and download.** Guest climbs move into the new account. Changes made offline catch up. The four sample gyms need real ids first, and place names need a 60 letter limit in the app.
5. **Friends.** Real follows, feed and cheers, then blocking and reporting.
6. **Photos.** Private storage, with the location removed from each photo before upload.
7. **Apple and Google sign-in**, with the move to a development build.

## What only you can do

1. Make a free project at supabase.com. Choose the Sydney region, which is closest to your users. It cannot be changed later.
2. Put the project URL and the **publishable** key in `app/.env.local`. I will add an example file showing the two lines. That key is meant to ship inside apps; the row level security rules are what protect the data.
3. Keep the **secret** key and the database password to yourself. They must never go in the app, the repo or this chat.
4. Before anyone outside your team signs up, choose an email sending service. Supabase's built-in one only delivers to members of your project's team, and only 2 messages an hour. It is enough for building and testing.

## Running the tests

From `backend/`, run `npm install` once, then `npm test`. They use a real Postgres 17 that runs inside Node, with a small stand-in for Supabase's sign-in, so no Docker, project or internet is needed. They do not cover Supabase's own API or sign-in, which get checked once the project exists.

## Not included

Comments, direct messages, private accounts with follow requests, and notifications.

## Checked against

Supabase docs on [API keys](https://supabase.com/docs/guides/api/api-keys), [regions](https://supabase.com/docs/guides/platform/regions), [email sending](https://supabase.com/docs/guides/auth/auth-smtp) and [Apple sign-in](https://supabase.com/docs/guides/auth/social-login/auth-apple), and Expo's [Apple sign-in page](https://docs.expo.dev/versions/latest/sdk/apple-authentication/), on 20 December 2026.

## Proposed decisions for `decision.md`

> **On-device first, synced to Supabase.** Climbs are saved on the phone and then uploaded, with ids made on the phone. **Why:** gyms often have poor signal, and guests can log before making an account. **Revisit if:** keeping two phones in sync causes more trouble than offline logging is worth.

> **Names are checked on the server.** Names, usernames and bios are only written by a server function that repeats the app's checks. **Why:** checks inside an app can be bypassed. **Revisit if:** the app grows beyond English, because the word list only covers English.
