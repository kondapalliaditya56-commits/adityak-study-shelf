# Current Affairs Notebook: adding a magazine

`canb.py` adds one monthly magazine to `ca-notes.html` and rebuilds every link between notes, past-year questions (PYQs) and notebook chapters. Everything it needs is in this repo. The reading code is not: take it from the private project doc `claude/ca-automation.md` and set it as `CANB_KEY`. Never commit the code, the magazine text or WORK files. Keep WORK outside the repo.

Needs `pip install cryptography --break-system-packages`. MONTH is `12` for December 2026, then YYMM (`2701` = January 2027).

1. **Text.** `project_read` the PDF in the project and copy the text file it returns to `WORK/mag.txt`. If it comes inline, save it unchanged. If the text looks cut short, read it with `original: true` and use `pdftotext`.
2. **Notes.** `canb.py draft WORK MONTH WORK/mag.txt`, then read `WORK/items.txt`.
   - NOT FOUND titles: `WORK/anchors.json` = `{"1.2": "first words of its text line"}`.
   - ROUND-UP, LONG or PARENT items: `WORK/splits.json` = `{"5.5": [[1, "Asian Elephant", 2], [23, "Andaman Cobra", 2], [40, null, 0]]}`. Each entry is line number, title, and lines to skip after it; `null` drops the lines up to the next entry.
   - Run draft again until no item needs attention. Every topic in the contents must be there.
   - Another publisher's layout: write a small parser in WORK that makes the same `items.json` (`id, m, a, t, s, b`) with `canb.blocks()`. Do not summarise the note text.
3. **Questions.** `canb.py themes` lists themes and micro-themes. Write `WORK/q.txt`, one line per note, reusing micro-theme names wherever one fits:
   - Statements: `12-1.1|Polity/4|Collegium and appointments|the collegium system|First~Second~Third|TTF|Why the false one is wrong.`
   - One best option: `12-1.2|Economy/2|Price indices|Question text?|*Right~Wrong~Wrong~Wrong||Short reason.`
   - No question (ethics essays only): `12-9.1|Ethics/1|Public duty`
   - Use only facts printed in the note. Plain words, one clear right answer, no trick wording. Mix answers: for two-statement questions spread TT, TF, FT and FF. `|` and `~` cannot appear inside text.
   - `canb.py qcheck WORK MONTH`, and check every CHECK line against the note.
4. **Links.** `canb.py cand WORK MONTH`, then read all of `WORK/cand.txt`. Write `WORK/picks.txt`, for example `12-1.1:ac1 12-1.2:2`. Letters are PYQs, numbers are chapter sections. Pick only pairs on the same topic: a shared word is not enough, and no link is better than a loose one. Lines with `=` come from the magazine itself and link by themselves; add `0` to drop them for that note.
5. **Build.** `canb.py build WORK MONTH`, then `canb.py check` (must say `problems 0`). Open `ca-notes.html` at 390 px wide in Playwright with a local server: unlock with `#k=CODE`, open `#n-<id>` for two new notes, follow one PYQ link and one chapter link, and check there are no page errors.
6. **Deploy.** Commit, `git pull --rebase`, push to main. GitHub needs about 5 minutes; check that `sw.js` on the live site shows the new number.
7. **Artifacts.** Update the four private artifacts with `publish_files`, taking `base_version` from `get_artifact`: the notebook gets `index.html`, `ca.json` and `notes.json` from `WORK/artifacts/`; Prelims, Mains and Sociology each get `questions.json` from `pyqdata/prelims.json`, `mains.json` and `sociology.json`.
8. **Record.** Add the file name and month to the table in `claude/ca-automation.md` and update the counts in `claude/current-affairs-notebook.md`.

To rebuild the links only (after chapters or PYQs change): `canb.py build WORK`, then `check`.
