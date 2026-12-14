# Changelog

## 1.1.0 - 2026-12-15

- Continue long narrative blocks across pages and start the following block on a new page.
- Align contents page numbers and indent bold subsections with consistent font sizes.
- Add selected-text bold, italic and underline controls using portable text markers in saved records.

## 1.0.28 - 2026-12-13

- Removed the editor's nested height-limited scroll area so long PE forms and subsequent settings are reachable with normal page scrolling.
- Made the desktop preview sticky and independently scrollable; opening settings navigates the preview without scrolling the page through report pages.
- Kept mobile layouts and printed reports in normal document flow without preview height restrictions.

## 1.0.27 - 2026-12-13

- Removed combined/selected PE table controls and aggregate summaries; each table now has separate preliminary design calculations.
- Added a manual description per PE table, displayed below its totals and retained in saved/exported records.

## 1.0.26 - 2026-12-13

- Removed manual PE rounding / controlled adjustments from all table editors, report summaries and calculations.
- Discarded legacy adjustment fields when loading records; automatic per-row PE rounding remains in place.

## 1.0.25 - 2026-12-13

- Added multiple PE tables with independent premises, remarks, existing PE options and adjustments.
- Added manual zone names with automatic Jadual x.y : Pengiraan Penduduk Setara (zone) captions.
- Added combined PE totals or single-table selection for preliminary design, while displaying all tables in the report.
- Preserved legacy PE records as the first table and included additional tables in saved/exported records.

## 1.0.24 - 2026-12-13

- Hide and close editor panels for excluded contents sections; restore them on inclusion without removing saved inputs.
- Synchronize dropdown, appeal subsection and figure numbering with the active report section order.
- Map preview navigation by stable section IDs rather than dropdown positions.

## 1.0.23 - 2026-12-13

- Added separate figure uploads for appeal subsection 6.1 and proposal subsection 6.2, rendering each set after its own narrative.
- Preserved existing section 6 images as proposal figures and retained independent appeal images when switching submission stages.
- Numbered subsection figures as Rajah 6.1 / 6.2, adding a final sequence number for multiple images.

## 1.0.22 - 2026-12-13

- Replaced Rayuan with Rayuan Teknikal IWK and added Rayuan Teknikal SPAN, migrating legacy Rayuan records to IWK.
- Added conditional Rayuan and Cadangan sistem rawatan subsections under section 6 for either appeal stage, including contents entries and page numbers.
- Added a saved appeal narrative field and required-field check for appeal submissions.

## 1.0.21 - 2026-12-13

- Renamed Criterion to Kriteria and Add criterion to Tambah kriteria.
- Fixed average daily flow (210 liter/hari), minimum velocity (0.8 m/s) and maximum velocity (4.0 m/s) in the report, removing their editable rows.
- Removed legacy editable copies of these criteria when loading saved or imported records.

## 1.0.20 - 2026-12-13

- Added a 20%-100% image width slider per figure, with live preview and saved/exported sizing.
- Kept images centered and proportionally fitted within the report height limit.

## 1.0.19 - 2026-12-13

- Added multiple JPG/PNG uploads, manual titles and explanatory paragraphs to sections 1.0, 5.0 and 6.0.
- Centered report images and captions, with automatic Rajah 1 / Rajah 1.1 numbering per section.
- Preserved images in saved and exported records and waited for images before pagination.

## 1.0.18 - 2026-12-13

- Split Report narrative into individual panels for sections 1.0, 2.0, 5.0 and 6.0, ordered with the other report settings.
- Integrated criteria and hydraulic basis notes into existing 3.0 and 8.0 panels.
- Updated automatic preview navigation for the separate panels.

## 1.0.17 - 2026-12-13

- Renamed cover settings to Muka Hadapan and updated date, project, client and submission labels.
- Fixed the report title to LAPORAN KEJURUTERAAN SISTEM PEMBETUNGAN, including imported records.
- Added Rayuan before UR20A in submission options.
- Enabled and preserved Rujukan IWK for UR20A and displayed it on the cover when supplied.

## 1.0.16 - 2026-12-13

- Removed Delete selected from Open Saved Project and its click handler.

## 1.0.15 - 2026-12-13

- Aligned proposed and existing PE editor headings.
- Removed the PE/unit column from both PE editors while retaining automatic rates in calculations and reports.
- Added manual remarks per premises row, preserved in saved/imported records and displayed beneath the premises in the report.

## 1.0.14 - 2026-12-13

- Allow only one editor settings panel open at a time, including New Project and Open Saved Project; opening another automatically closes the previous panel.

## 1.0.13 - 2026-12-13

- Opening a report settings panel scrolls its corresponding A4 preview section into view, aligned with the panel heading on desktop.

## 1.0.12 - 2026-12-13

- Separated New Project and Open Saved Project into independent collapsible settings panels.
- Moved New blank record into New Project alongside the project-copy name and save action.
- Documented version increments for every minor or major change.

## 1.0.11 - 2026-09-29

- Changed exported JSON record filenames and Save as PDF suggested names to use `New project copy name - ddmmyy - Report code`.
- Prevented repeated date/report-code suffixes when exporting again from an already dated project copy name.

## 1.0.10 - 2026-09-29

- Updated PE calculation for categories stated per `100m2 gross area` so users enter the full gross area in m2, for example `532`, and the app calculates `quantity / 100 x PE rate`.
- Rounded PE subtotals and totals up to whole-number PE values for the report table and downstream preliminary calculations.
- Clarified the PE input label and note for quantity / full gross area entry.

## 1.0.9 - 2026-06-17

- Loaded PE premises dropdown values from `MSIG Vol 1 Planning Principle and Tools.pdf`, Table 3-1: PE for Various Premises/Establishments.
- Kept the password gate active with default password `pendksi1`.
- Removed the Word export button and related browser export logic.
- Kept local usage available through `npm start` while GitHub Pages remains the shared live version.

## 1.0.8 - 2026-06-17

- Made existing PE optional.
- Changed PE inputs to use a premises dropdown with automatic PE/unit display.
- Removed manual PE subtotal input; subtotal is calculated from quantity and PE/unit.

## 1.0.7 - 2026-06-17

- Added password gate with default password `pendksi1`.
- Added an existing PE table with an option to include or exclude it from total PE.
