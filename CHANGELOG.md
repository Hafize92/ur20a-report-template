# Changelog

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
