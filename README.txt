Study Shelf (installable offline app)

1. Upload this whole folder to any static host that gives you an https link.
   Easiest: Netlify Drop (app.netlify.com/drop), Cloudflare Pages (Upload assets) or GitHub Pages.
2. Open the https link on your tablet in Chrome (Android) or Safari (iPad).
   Android Chrome: menu > Install app (or Add to Home screen).
   iPad Safari: Share > Add to Home Screen.
3. Open it once while online. After that it works without internet, including every image.
When new chapters or notebooks are added, upload the new folder over the old one. The app shows a 'Reload to use it' note when the update has downloaded. Your progress stays on the tablet; use Backup on the shelf to keep a copy.

CALENDAR SYNC
calendar.json is refreshed every ~15 minutes by .github/workflows/cal-sync.yml from the
private iCal address of Google Calendar (repo secret CAL_ICS_URL). Study Shelf reads it
when the live connector is not available (laptop, phone, installed app).

READ ALOUD
readaloud.js adds a speaker button (bottom left) to every notebook page. Tap it to hear the page
from where you are; select text and tap Listen to hear only that. After generating new pages,
run: python3 tools/add_readaloud.py

SEARCH CHECK
python3 tools/audit_search.py checks that every search result opens an existing page and section.

HOME SCREEN
index.html has five tabs (Today, Recall, Learn, Notebooks, Progress; links like index.html#books work).
search-all.json (search across all notebooks) and mnemonics.json (mnemonic of the day) are built by
python3 tools/build_search_all.py and python3 tools/build_mnemonics.py. Re-run both after notebooks change.

READ ALOUD VOICES
The speaker button ranks the voices on the device and picks the most natural Indian English one (Edge: Neerja or Prabhat; iPhone and iPad: Rishi or Veena Enhanced; Android: Google English India). Change it in the panel. Tips are under 'More natural voices'.

DAILY CURRENT AFFAIRS (Learn tab)
- cadaily/<yyyy-mm>.json is built from a monthly magazine by tools/build_ca_daily.py <magazine.txt> <yyyy-mm> "<Month Year>"; add the month to cadaily/manifest.json (newest first) and cadaily.js + sw.js FILES.
- Each day: core items (read in full) and rapid-fire items, picked by PYQ priority, newest month first. Tabs: Read, Cards (Leitner boxes 10 min/1/3/7/21 days), Quiz (magazine PYQs), Write (keyword recall), Plan. Progress is saved on the device (localStorage ca:v1).
- Curated hooks/mnemonics live in tools/ca_curated_<yyyy-mm>.json.

GOVERNMENT SCHEMES (Learn tab)
- schemes/schemes.json is built by tools/build_schemes.py from tools/schemes_src/b*.py (one dict per scheme: ministry, year, features, data, news matches from the magazines, memory hook, traps, mains angle, related schemes). Flashcards and MCQs are generated from those fields.
- Tier A = high yield (Prelims and Mains), Tier B = lower. The daily queue is Tier A first, mixed across categories. Progress in localStorage 'sch:v1'.
- To add schemes: append a dict to a new tools/schemes_src/bN.py, run the builder, bump the sw.js cache.

FOCUS SESSIONS (focus.js, every page)
- Today tab: pick subject, optional topic, 25/50/90 or custom minutes. The timer is a wall-clock end time stored in localStorage 'ss:focus:v1', so it survives reloads, app switches, screen lock and a closed tab. Pause, +5 min, Finish (logs elapsed minutes) or Discard.
- A floating pill shows the time on every page while a session runs; tap it to reopen the full-screen timer. Completion plays a chime, vibrates and (if allowed) sends a notification; an optional 5-minute break follows.
- Finished minutes go into the Progress bars (hub H.fo) via ssFocusApply(); a session finished on a chapter page is applied the next time the hub opens.
- Reading pages: the Focus button in the top bar (or Aa > Focus mode) hides the toolbar; the state is remembered; Esc or Exit focus leaves it. The top dock can start a block for the chapter you are reading.
- focus.js is added to every notebook page by tools/add_readaloud.py. Deep link: index.html?focus=1#today.

STEP 2027 BOARD (step-core.js, step.js, step.css, step-plan.json)
- Today tab shows the live block, unanswered blocks, lives, and the day's timetable. Plan tab: Week, Calendar, Backlogs, Journal, Passport, Progress, Sheets.
- step-core.js is the engine (no DOM, runs in Node). step.js is the screen. Records: localStorage 'step:v1', sections b (blocks), j (journal), wk, mo, sb (subjects), bk (backlog totals), tp (topic edits); each entry has u = time in ms and the newest wins when devices merge.
- Rules: blocks b1, b2, mq, bl, so and the Sunday test cost a life when missed; 2 lives a week; missed blocks go to Sunday Life 1 (150 min) and Life 2 (180 min); order Sociology, STEP subjects, test, backlog, MCQs; a third miss raises the warning.
- From 1 March (office days): 6:30 wake, b1 7:00-9:00, evening 8:00-10:30 (so: Sociology till 81 are done, then the second STEP block; b2 in April and May) and mq 10:30-11:30. Sundays stay as in the leave. Times are in slots off/rev in tools/step_build.py.
- Recall: step.js autoRecall() makes one recall topic (id st-<date>|<block>) for every block marked Done; topics sync between devices in state.rc (newest t wins).
- Sheets: every sync with changes rewrites whole tables (body.full). Script source: tools/step-sync.gs, without the sheet IDs; design() in it redraws the tracker.
- Filled pages: step-pages.js draws his entries on the original journal and passport PDFs (tpl/*.bin, AES-GCM; key in state cf.tk, never in this repo) and saves PDF or PNG.
- Weekly update: put the official STEP topics in OFFICIAL in tools/step_build.py, add the week number to officialWeeks, run python3 tools/step_build.py, bump sw.js, push.
- Google Sheets: the app posts to the owner's own Apps Script web app. The URL is pasted on each device and is never in this public repo. Do not put sheet IDs or the script here.
