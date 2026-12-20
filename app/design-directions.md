# BouldR design directions

**Status:** Squeeze is chosen and built as clickable screens in `app/src`. Fresh Ink and Noodle are kept here as documented alternatives and are not built.

Each direction starts from a different idea of **what a logged climb is**:

| | Squeeze | Fresh Ink | Noodle |
|---|---|---|---|
| A climb is | a hold you keep | a poster you print | a line you draw |
| Built from | tactile objects | type and ink | a character |
| Attempts appear as | chalk left on the hold | echoes of the print | falls in the line |
| A flash looks like | a spotless hold | a perfect print | one unbroken line |
| Your profile is | a wall you fill | a street of posters | a route you climb |
| Colour comes from | the whole screen | two overlapping inks | holds only, on a plain page |
| Energy | chunky, physical | loud, graphic | silly, warm |

## Shared by all three

- **Same flow, same placeholder climbs**, so you are comparing design and not content. Grade, colour, result and attempts first, with photo and caption optional. Each gym has its own grades.
- **Three results:** sent, flashed, or still projecting. One attempt plus a send is a flash automatically. A project is a normal thing to post, and falls are never shown as failure.
- **Route colours always carry their name.** "Blue" is written on the chip, not only shown.
- **Haptics:** a light tick when a value changes, one thud when the post lands. Never the only feedback.
- **Reduce motion:** the celebration becomes a short fade to its finished state. The copy and the send/flash difference stay.
- **Photos are drawn placeholders** in Phase 1, since there is no camera work yet.

---

## 1. Squeeze (chosen)

**Concept:** every climb you log becomes a chunky hold, and you bolt it onto a wall that is yours.

The grade *is* the shape. V0 is a fat, friendly jug. As the grade rises the hold gets smaller, thinner and meaner, until V10 is a nasty little crimp. You set the grade by squeezing the hold between your fingers or dragging up and down beside it.

```
 Composer                   Profile
+--------------------+    +--------------------+
| [ photo          ] |    | Mika        47     |
|                    |    |             holds  |
|      ######        |    |  .  ##  .  .  #  . |
|    ##########      |    |  ###  .  #  .  .   |
|    ###  V4  ##     |    |  .  .  ###  .  ##  |
|      #######       |    |  ##  .  .  #  .  . |
|   squeeze to grade |    |  .  #  .  ###  .   |
| o o o (Blue) o o o |    |  your wall, drag   |
| [ Bolt it on     ] |    |  to look around    |
+--------------------+    +--------------------+
```

**Typography**
- Display: **Bagel Fat One**. Swollen and soft, it looks like it was moulded from the same resin as the holds. Grades sit inside the hold like a cast-in logo.
- Body: **Figtree**. Clean, with round shapes that suit the display face.

**Colour**
- The chosen route colour floods the composer, in a pale tint with the hold at full strength. Pick yellow and the room turns yellow.
- Everywhere else is a calm painted gym panel with a faint grid of bolt holes.
- Light: panel `#DCE4E8`, raised panel `#F3F7F8`, ink `#1D2B36`. Dark: panel `#1B2A33`, raised `#263944`, ink `#EAF1F3`.
- Holds: red `#E5383B`, orange `#F9812A`, yellow `#FFC928`, green `#2FA84F`, blue `#2176E8`, pink `#F565A6`, plus black, white and others.

**Motion style:** things have weight. Holds squash under a thumb and spring back. Opening a climb grows its hold from the wall into the detail screen.

**The "post a climb" moment**
- **Sent:** the hold flies to your wall, spins a quarter turn as the bolt tightens, and thuds in. Chalk puffs out and nearby holds rattle. It keeps chalk smudges: the more attempts, the chalkier.
- **Flashed:** the hold slams in spotless and glossy. The shock rolls across the wall and every hold jumps in a wave. "Not a speck of chalk on it."
- **Nugget:** "Third V4 this month. They're getting smaller."

**Profile with progress:** the wall is the chart. Each band of wall is a month, so you can see holds shrinking as you improve. Tapping a grade makes matching holds pop forward.

**What makes it original:** the grade is something you feel and shape instead of a number in a picker. Progress is visible without a graph.

**Main risk:** chunky 3D shapes can look like a kids' game. Matte surfaces, few highlights and quiet surroundings keep it grown up.

---

## 2. Fresh Ink (alternative, not built)

**Concept:** every climb gets its own gig poster, printed the moment you post it.

You don't fill in a form. You edit the poster itself: tap the giant grade to change it, swipe to change ink, and type your caption as the headline. The finished post is already a share card.

```
 Composer                   Profile
+--------------------+    +--------------------+
|+------------------+|    | MIKA               |
||  V4V4            ||    | +------+ +---+     |
||   V4             ||    | | V4   | |V2 |     |
||  [photo, 2 inks] ||    | |      | +---+     |
||                  ||    | |      | +---+     |
|| HEEL HOOK OR     ||    | +------+ |V5 |     |
|| GO HOME          ||    | +---+ +--+   |     |
|| Urban Climb, Sat ||    | |V3 | |  +---+     |
|+------------------+|    | October: 14 prints |
| ink o o o   Print  |    | mostly blue        |
+--------------------+    +--------------------+
```

**Typography**
- Display: **Bowlby One**. Wide, heavy and based on old printed poster lettering. Used enormous, often cropped by the poster's edge.
- Body: **Familjen Grotesk**. Plain enough to read small, with slightly odd details.

**Colour**
- Strict rule: each poster uses **two inks only**, the route colour plus a deep blue. Where they overlap they make a third, darker colour.
- The app around the posters is almost colourless, so the posters do all the shouting.
- Light: wall `#E3E8E4`, poster stock `#F7F9F6`, blue ink `#1C2270`. Dark: wall `#151A45`, stock `#222861`, pale ink `#E6EAF8`.
- Route inks: red `#F0433A`, orange `#FF8A1F`, yellow `#FFD21F`, green `#00A36C`, blue `#2C7BE5`, pink `#FF5C9E`.
- One special ink, fluorescent coral `#FF4B5C` with a halftone burst, is reserved for flashes and personal bests. It always comes with the word "Flash" or "New best".

**Motion style:** flat and snappy, like paper. Sheets slide, flip and stick. Ink lands in layers. Opening a climb pulls its poster off the wall to full screen.

**The "post a climb" moment**
- **Sent:** the press rolls down the screen and lays the route ink, then the blue, with a tick for each pass and a thud as the sheet drops. Each attempt leaves a slightly offset echo of the grade, so a ten-try battle looks gloriously messy. The poster is then slapped onto your wall.
- **Flashed:** one pass, perfectly aligned. The special ink bursts behind the grade, then copies shoot out and paste themselves across the whole screen. "First try. Print a thousand."
- **Nugget:** pasted across the corner like a sticker: "New highest grade".

**Profile with progress:** a wall of overlapping posters, with harder climbs printed larger. Each month ends in a summary poster built from your real numbers, which leads naturally to Wrapped-style recaps.

**What makes it original:** the composer and the result are the same object, and the attempts design the artwork. No two climbs print alike.

**Main risk:** loud type can tire the eye in a long feed. Plain surroundings and one poster at a time in the feed control that.

---

## 3. Noodle (alternative, not built)

**Concept:** a very long-armed climber called Noodle climbs through the app with you, drawing your story in a single line.

Going up is progress everywhere. The composer is a small route: start at the bottom with the photo, then reach up through grade, colour and attempts to "Top out". Noodle's arm stretches to each step as you finish it.

```
 Composer                   Profile
+--------------------+    +--------------------+
|     ( Top out )    |    |   you are here     |
|          |         |    |      \o/   V5      |
|   (tries: 4)       |    |       |            |
|         \          |    |    ___/   V4 sent  |
|       (Blue)       |    |   (                |
|        /           |    |    \_/\_  V4       |
|    (V4)            |    |         )  4 tries |
|      \             |    |    ____/           |
|       o            |    |   (     V3 flashed |
|  [ photo      ]    |    |    \  scroll up    |
+--------------------+    +--------------------+
```

**Typography**
- Display: **Darumadrop One**. Rounded and slightly wonky, with strokes like Noodle's limbs, so words and drawing look made by the same pen.
- Body: **Atkinson Hyperlegible**. Designed for low-vision readers; it steadies the wobbly display face.

**Colour**
- The quietest of the three: a plain page, one thick line, and colour **only** on holds. When something is coloured, it is a climb.
- Light: chalk white `#FAFCFB`, line `#22302C`, soft mat `#E4EDE9`. Dark is a chalkboard: board `#17352E`, line `#F1F6F3`, mat `#21463D`.
- Holds: red `#E8453C`, orange `#F58A2E`, yellow `#F7C62F`, green `#3BA55D`, blue `#3A7FE0`, pink `#EE6FA8`. Flat fill with a thick outline.

**Motion style:** stretchy. Limbs reach, overshoot a little and settle. The line connects screens: open a climb and the line pulls you into it. Noodle stays still while you read or type.

**The "post a climb" moment**
- **Sent:** Noodle climbs your route, replaying your attempts as quick comic falls, each one a loop in the line (long battles are shortened). Then a slap on the top hold, a thud, a chalk puff and a happy dangle.
- **Flashed:** no falls. Noodle goes up in one continuous swoop, shoots past the top, and the line keeps going to write "flash" across the screen. "One line. No notes."
- **Nugget:** Noodle holds it up on a sign: "Your third V4 this month".

**Profile with progress:** one long line you scroll *up*, from your first climb to today. Loops show battles and clean strokes show flashes. A compact summary of top grade, sends and flashes stays pinned.

**What makes it original:** attempts become a doodle that is unique to each climb, and the app has a character to love. Its feed reactions could be Noodle gestures.

**Main risk:** a mascot can become annoying, and bottom-up screens are unfamiliar. Noodle only performs at celebrations, every step can be tapped in any order, and each has a plain label. This direction also needs the most drawing work.

---

## My recommendation

**Squeeze.** It comes most directly from climbing, makes logging fun in itself, and fits the later feature where users tap real holds on a photographed wall.

Choose **Fresh Ink** if sharing matters most, or **Noodle** if you want the most distinctive personality. One idea could move across without muddying Squeeze: Fresh Ink's share poster.

## Squeeze as built

**Fast logging.** Open, tap a grade, tap the result, tap "Bolt it on". The screen starts from your last climb at that gym. Squeezing or dragging the hold is the playful way to do the same thing as tapping a grade. Photo and caption can be ignored.

**Celebrations that stay short.** The first two of each result play in full, then a quick version takes over. A new highest grade always plays in full. Tapping anywhere skips to the end, the buttons work from the first frame, and "Play it again" replays the full version.

| | Full | Quick |
|---|---|---|
| Sent | 1.3 s | 0.7 s |
| Flashed | 1.6 s | 0.8 s |
| Projecting | 1.5 s | 0.7 s |

### Grades belong to the gym

Each gym has its own ordered list of grades, easiest first. A grade is a name with an optional colour, so one system covers colour circuits, V grades, numbers, or a mix such as "Pink" followed by "Comp".

- **Hold shape leans on position in the list, loosely.** See "Hold shapes" below.
- **Two kinds of colour gym.** If the holds match the grade colour, picking the grade is enough. If the gym tags grades separately, the log screen still asks only for the grade colour, and a different hold colour can be added under Details. Gyms without coloured grades get one row, labelled "Hold colour".
- **No comparing across gyms.** Blue at one gym is not blue at another, so "hardest" and "new best" are per gym and nothing is converted to V grades.
- **Old climbs keep the grade they were logged with**, even if the gym's list is edited later.
- **Presets are starting points.** The sample colour orders are placeholders, not any real gym's grading.

### Hold shapes

Small does not always mean hard, so shape and grade are only loosely linked. There are nine kinds: jug, ear, horn, wedge, sloper, pocket, pinch, edge and crimp. Each covers a wide, overlapping range of grades. Crimps only turn up on harder climbs and jugs on easier ones, but a big blank sloper can be almost anything. Every log gets a fresh set of shapes, and grades close together on the scale avoid sharing a kind.

Each kind also has its own surface: a deep scoop on jugs, rings on ears, grooves on horns, flat faces on wedges, sandpaper on slopers, holes on pockets, ribs on pinches, slate layers on edges and scratches on crimps. The surface fades out while you squeeze between grades and fades in on the one you land on.

### Outdoors

A place can be real rock (sandstone, granite, basalt or limestone) instead of a gym. Climbs there are angular, gritty rocks with no bolts, the wall becomes a rock face, and the hold colour question disappears. V grades and Font grades are both available. The wording changes too: you "chalk it up" and "top out" rather than bolting anything on.

### Profile

Your profile is your wall for **today, this week or this month**, with arrows to step back through earlier ones. Quiet days use bigger holds so the wall never looks abandoned. There is deliberately no yearly view: the year has its own recap.

### Friends

- The feed shows shared climbs from you and the people you follow, newest first. Each post is a slice of wall tinted by the climb.
- Reactions are "Allez!", "Fist bump" and "Chalk up".
- **Sharing is opt-in.** Climbs start as "Just me". Switching to "Friends" is remembered for the next log.
- Tapping someone opens their wall, showing only what they shared.
- Not built yet: comments, private accounts with follow requests, blocking and reporting. Apple requires blocking and reporting for apps with user posts.

### Not yet, and campus

- A climb that hasn't gone is saved like any other, with a paper **"Not yet"** sticker on its hold. The app never says "fail".
- Opening one of your own "Not yet" climbs lets you set the total tries, then choose "Still not yet" or **"Sent it!"**. Sending it removes the sticker, plays the celebration and moves the climb to today. It stays one climb, and its page says when you first tried it. An accidental send can be undone from the celebration or the climb's page, which puts back the old day and tries.
- **"Campus"** (no feet) is a separate switch, because it can go with a flash, a send or a "Not yet". It gets a strip of dark tape.
- Stickers show on the wall, in the feed, on the climb's page and while logging.

### Climb details

Grade, result and tries stay the whole job. A **Details** button beside the message opens two optional questions: what kind of climb it was (crimps, dyno, slab and so on, as many as apply) and whether it felt easier, about right or harder than its grade. Messages can be up to 280 characters. Anything skipped can be added later from the climb's own page.

### Fixing and deleting

**Edit climb** on your own climb's page corrects its grade, hold colour, result, tries and campus, as well as its details. A corrected climb keeps its day, unlike finishing a "Not yet". **Delete climb** sits at the bottom of the same form and asks once before deleting.

### First time in

- **Loading:** one hold being squeezed, shown only while the app gets ready. It never adds a wait.
- **Welcome:** the name, and a hold to squeeze that gets grumpier as it gets harder.
- **Get started is a climb.** One question per hold, with a wall of mixed holds behind it. Answering lets go of the hold and climbs to the next one: reach, dyno, traverse, rock over, swing, dyno, then a mantle over the top. A dyno sinks first, then flies with air rushing past and a bigger landing. Whichever hold gets caught rattles and puffs chalk, so you can see which one you are hanging on.
- Each move takes about a second. Tapping skips it, Back climbs down, and reduced motion swaps the questions with no movement.
- **The questions:** name, your hold, gym, what kind of climber you are, account, username, people to follow. The account can be skipped, which goes straight to the top. It ends on the log screen.
- Guests are asked to sign up when they share, follow or cheer. They only get the last three questions, then return to what they were doing.
- **Log in is one page.** The hold above the form reacts: "Who?" for the email, "Shhh" for the password, "Nope" and a shake for a mistake, "Allez!" and off it jumps when you are in.
- **Names** are checked for offensive words, including number swaps and spacing, and usernames also for names that could pass for BouldR staff. The server has to repeat these checks once accounts are real.
- Accounts are a preview: nothing is checked or sent. Logging in opens the sample climber, Mika. Signing up starts an empty wall.
- Still to do when accounts are real: the official Apple and Google buttons, links to the terms and privacy policy, logging out and deleting the account. See `backend/SUPABASE_PLAN.md`.

### Saved on the phone

- Climbs, places, your profile, who you follow and your cheers are kept on the phone and survive closing the app. Each change saves as it happens, with no save button.
- They live in a small SQLite database, one row per climb, so a damaged climb is skipped without taking the others with it. The web version uses the browser's storage instead, for trying things out.
- Climb ids never repeat, even between phones, ready for uploading later.
- If a save fails, a red banner stays up until it works. If the climbs cannot be read, the app stops and says so, because carrying on could write over them.
- Closing the app during the first-time questions starts them again. Closing it between making an account and picking a username leaves you a guest.
- **Start over**, under your wall, erases everything on the phone after asking once. It stands in for logging out until accounts are real.
- Friends and their climbs are still samples, so they are made fresh each time.

### The year recap

"Your 2026 on the wall" opens from the profile once a year has at least five climbs. In January it stays on the year that just ended.

- Up to nine full-colour slides: intro, every climb on one wall, busiest month, tries and falls, flashes, top colour, toughest climb, places, and a card to share.
- Tap right for next, left for back, hold to pause. Slides move on after six seconds, but never with a screen reader or reduced motion on.
- Hardest climbs are listed per place, because grades are never compared between gyms.
- The shared image shows one person's totals, busiest month and most-visited place. It has no captions or individual grades.

**Proposed decision for `decision.md`** (for you to add if you agree):

> **Per-gym grade scales.** Each gym defines an ordered list of grades, each with a name and an optional colour. Climbs store a copy of the grade and its relative difficulty within that gym. Grades are never converted between gyms. **Why:** Australian gyms commonly grade by colour and the order differs between gyms, so one global scale would be wrong. **Revisit if:** users want progress across gyms, in which case add an optional rough V range to each grade.
