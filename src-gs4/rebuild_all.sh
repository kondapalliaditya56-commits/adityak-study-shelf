#!/bin/sh
# Rebuild every GS-4 Ethics edition from ONE source (gs4_full.json + teacher_notes.json), then register the Study Shelf notebook.
# Add class notes to teacher_notes.json first; the same note lands in the Study Shelf, the flow-style PDF and the textbook PDF.
set -e
cd "$(dirname "$0")/.."
python3 -c "import sys,json;sys.path.insert(0,'src-gs4');import gs4data;json.dump(gs4data.load(),open('/tmp/gs4_merged.json','w'),ensure_ascii=False)"
python3 src-gs4/build.py /tmp/gs4out && python3 src-gs4/register.py /tmp/gs4out
python3 src-gs4/flowpdf/build_flow.py GS4-Ethics-Flow-Style-Notes.pdf
# textbook: needs the book builder environment (WeasyPrint, Inter and Lora fonts, chapter images); run from src-gs4/textbook
(cd src-gs4/textbook && python3 book.py /tmp/gs4_merged.json ../../GS4-Ethics-Textbook-Personal-Study-Edition.pdf full)
