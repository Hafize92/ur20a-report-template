import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import "../src/report-model.js";

const {
  APP_META,
  FIXED_CRITERIA,
  HYDRAULIC_FORMULAS,
  PE_PREMISES_OPTIONS,
  REPORT_CODE_OPTIONS,
  calculatePreliminaryDesign,
  createBlankRecord,
  createPeTable,
  peTableTitle,
  figureLabel,
  isAppealSubmission,
  proposalSectionTitle,
  normaliseRecord,
  requiredFieldsMissing,
  safeFileStem,
  summarisePe
} = globalThis.SwaReportModel;

test("figure records retain uploaded images and text across JSON round trips", () => {
  const record = createBlankRecord();
  for (const id of ["1.0", "5.0", "6.0", "6.1"]) {
    record.figures[id].push({ image: "data:image/png;base64,aGVsbG8=", width: 65, title: "Pelan tapak", description: "Penerangan tapak." });
  }
  const restored = normaliseRecord(JSON.parse(JSON.stringify(record)));
  assert.deepEqual(restored.figures, record.figures);
  assert.deepEqual(normaliseRecord({}).figures, { "1.0": [], "5.0": [], "6.0": [], "6.1": [] });
  assert.equal(normaliseRecord({ figures: { "1.0": [{ image: "https://example.com/image.png" }] } }).figures["1.0"][0].image, "");
});

test("figure labels adapt to single and multiple images for each supported section", () => {
  for (const id of ["1.0", "5.0", "6.0"]) {
    const number = id.split(".")[0];
    assert.equal(figureLabel(id, 0, 1), `Rajah ${number}`);
    assert.equal(figureLabel(id, 0, 2), `Rajah ${number}.1`);
    assert.equal(figureLabel(id, 1, 2), `Rajah ${number}.2`);
  }
});

test("imported figure widths default for old records and stay within slider bounds", () => {
  const restored = normaliseRecord({ figures: { "1.0": [
    {}, { width: "invalid" }, { width: 5 }, { width: 150 }, { width: "55" }
  ] } });
  assert.deepEqual(restored.figures["1.0"].map((figure) => figure.width), [100, 100, 20, 100, 55]);
});

test("appeal and proposal figures remain independent with subsection numbering", () => {
  const legacy = normaliseRecord({ figures: { "6.0": [
    { image: "data:image/png;base64,aGVsbG8=", title: "Cadangan asal" }
  ] } });
  assert.equal(legacy.figures["6.0"][0].title, "Cadangan asal");
  assert.deepEqual(legacy.figures["6.1"], []);
  legacy.figures["6.1"].push({ image: "data:image/png;base64,aGVsbG8=", title: "Rayuan" });
  legacy.cover.reportCode = "UR20A";
  const restored = normaliseRecord(JSON.parse(JSON.stringify(legacy)));
  assert.equal(restored.figures["6.1"][0].title, "Rayuan");
  assert.equal(restored.figures["6.0"][0].title, "Cadangan asal");
  assert.equal(figureLabel("6.1", 0, 1), "Rajah 6.1");
  assert.equal(figureLabel("6.2", 0, 1), "Rajah 6.2");
  assert.equal(figureLabel("6.1", 1, 2), "Rajah 6.1.2");
  assert.equal(figureLabel("6.2", 0, 2), "Rajah 6.2.1");
});

test("a blank template retains formal UR20A report defaults", () => {
  const record = createBlankRecord();
  assert.equal(record.cover.reportCode, "UR20A");
  assert.equal(record.criteria.length, 2);
  assert.equal(record.appendices.length, 3);
  assert.equal(record.site.existingSystemStatus, "existing");
  assert.equal(record.site.introductionType, "new-school");
  assert.equal(record.site.lotNumber, "");
  assert.equal(record.narrative.introductionAdditional, "");
  assert.equal(record.design.peakFactorCoefficient, "3.4");
  assert.equal(record.cover.certifierName, "Ir. Dr. ZURAIDA BINTI ZAINI RIJAL");
  assert.equal(FIXED_CRITERIA[0].value, "210");
  assert.equal(FIXED_CRITERIA[1].value, "0.8");
  assert.equal(FIXED_CRITERIA[2].value, "4.0");
  assert.equal("revision" in record.control, false);
  assert.equal("status" in record.control, false);
  assert.equal(record.contentsSections.length, 9);
  assert.equal(record.contentsSections.find((section) => section.id === "5.0").enabled, "yes");
  assert.equal(record.contentsSections.find((section) => section.id === "6.0").enabled, "yes");
  assert.equal(record.hydraulic.formulaId, "");
  assert.equal(APP_META.appName, "IWK Report Template");
  assert.equal(APP_META.credit, "Hafize | Version 1.0.28");
  assert.equal(APP_META.authKey, "ur20a-report-template-auth-v1");
  assert.equal(record.peRows[0].premisesId, "");
  assert.equal(record.peRows[0].unit, "");
  assert.equal(record.existingPeEnabled, "no");
  assert.equal(record.existingPeRows[0].unit, "");
  assert.equal(record.includeExistingPeInTotal, "no");
  assert.deepEqual(PE_PREMISES_OPTIONS[0], {
    id: "residential-unit",
    premises: "Residential",
    rate: "4",
    unit: "residential unit"
  });
  assert.equal(
    PE_PREMISES_OPTIONS.find((option) => option.id === "school-day-student").unit,
    "student"
  );
  assert.equal(
    PE_PREMISES_OPTIONS.find((option) => option.id === "airport-employee").rate,
    "0.3"
  );
  assert.equal(
    PE_PREMISES_OPTIONS.find((option) => option.id === "others-100m2").unit,
    "100m2 gross area"
  );
  assert.deepEqual(REPORT_CODE_OPTIONS, [
    "Rayuan Teknikal IWK",
    "Rayuan Teknikal SPAN",
    "UR20A",
    "SWA-P",
    "SWA-D",
    "SWA-C",
    "PDC1 Pelan Perancangan",
    "PDC2 Paip Retikulasi"
  ]);
});

test("missing standard report sections are restored while additional content is preserved", () => {
  const record = normaliseRecord({
    contentsSections: [
      { id: "1.0", number: "1.0", title: "PENGENALAN", enabled: "yes" },
      { id: "custom-10", number: "10.0", title: "CATATAN", enabled: "yes", content: "Nota" }
    ]
  });

  assert.equal(record.contentsSections.find((section) => section.id === "5.0").enabled, "yes");
  assert.equal(record.contentsSections.find((section) => section.id === "6.0").enabled, "yes");
  assert.equal(record.contentsSections.find((section) => section.id === "custom-10").content, "Nota");
  assert.equal(record.contentsSections.find((section) => section.id === "custom-10").number, "10.0");
});

test("legacy fixed criteria are removed without losing custom criteria", () => {
  const record = normaliseRecord({ criteria: [
    ...FIXED_CRITERIA.map((criterion) => ({ ...criterion, value: "999" })),
    { item: "Jenis paip", value: "VC", unit: "" }
  ] });
  assert.deepEqual(record.criteria, [{ item: "Jenis paip", value: "VC", unit: "" }]);
  assert.deepEqual(FIXED_CRITERIA.map((criterion) => criterion.value), ["210", "0.8", "4.0"]);
});

test("contents sections are renumbered automatically after exclusions", () => {
  const record = normaliseRecord({
    contentsSections: [
      { id: "1.0", title: "PENGENALAN", enabled: "yes", number: "10.0" },
      { id: "2.0", title: "OBJEKTIF", enabled: "no", number: "2.0" },
      { id: "3.0", title: "KRITERIA REKABENTUK", enabled: "yes", number: "99.0" },
      { id: "custom-a", title: "SEKSYEN TAMBAHAN", enabled: "yes", number: "20.0" }
    ]
  });

  assert.equal(record.contentsSections.find((section) => section.id === "1.0").number, "1.0");
  assert.equal(record.contentsSections.find((section) => section.id === "2.0").number, "");
  assert.equal(record.contentsSections.find((section) => section.id === "3.0").number, "2.0");
  assert.equal(record.contentsSections.find((section) => section.id === "custom-a").number, "9.0");
});

test("PE summary ignores legacy manual adjustments", () => {
  const record = createBlankRecord();
  record.peRows = [
    { premisesId: "school-day-student", quantity: "360" }
  ];
  record.peAdjustment = "8";

  const result = summarisePe(record);
  assert.equal(result.rows[0].subtotal, 72);
  assert.equal(result.rows[0].premises, "Schools / Educational Institutions - Day School / Institutions");
  assert.equal(result.rows[0].unit, "student");
  assert.equal(result.total, 72);
  assert.equal("peAdjustment" in normaliseRecord(record), false);
});

test("multiple PE tables retain descriptions and independent preliminary calculations", () => {
  const record = createBlankRecord();
  record.peTableName = "Zone A";
  record.peTableDescription = "Penerangan Zone A";
  record.peRows = [{ premisesId: "school-day-student", quantity: "100", remarks: "Bilik Darjah" }];
  const zoneB = createPeTable();
  zoneB.peTableName = "Zone B";
  zoneB.peTableDescription = "Penerangan Zone B";
  zoneB.peRows = [{ premisesId: "others-100m2", quantity: "532" }];
  zoneB.existingPeEnabled = "yes";
  zoneB.existingPeRows = [{ premisesId: "school-day-student", quantity: "50" }];
  zoneB.includeExistingPeInTotal = "yes";
  zoneB.peAdjustment = "4";
  record.additionalPeTables.push(zoneB);
  const summary = summarisePe(record);
  assert.deepEqual(summary.tables.map((table) => table.total), [20, 26]);
  assert.equal(calculatePreliminaryDesign(record, 0).pe, 20);
  assert.equal(calculatePreliminaryDesign(record, 1).pe, 26);
  assert.ok(Math.abs(calculatePreliminaryDesign(record, 1).adwfLps - 26 * 150 / 86400) < 0.000001);
  assert.equal(summarisePe(record).total, 20);
  record.additionalPeTables[0].includeExistingPeInTotal = "no";
  assert.equal(summarisePe(record).tables[1].total, 16);
  const restored = normaliseRecord(JSON.parse(JSON.stringify(record)));
  assert.equal(restored.peRows[0].remarks, "Bilik Darjah");
  assert.equal(restored.additionalPeTables[0].peTableName, "Zone B");
  assert.equal("peAdjustment" in restored.additionalPeTables[0], false);
  assert.equal(restored.peTableDescription, "Penerangan Zone A");
  assert.equal(restored.additionalPeTables[0].peTableDescription, "Penerangan Zone B");
  assert.equal(summarisePe(restored).tables[1].description, "Penerangan Zone B");
  assert.equal(summarisePe(restored).total, 20);
});

test("legacy combination settings are discarded and blank PE tables remain independent", () => {
  const record = normaliseRecord({
    peRows: [{ premisesId: "school-day-student", quantity: "100" }],
    additionalPeTables: [null], combinePeTables: "no", selectedPeTable: "1"
  });
  assert.equal(summarisePe(record).tables[1].hasCalculatedValue, false);
  assert.equal(calculatePreliminaryDesign(record, 1).designPeakFlowLps, null);
  assert.equal("selectedPeTable" in record, false);
  assert.equal("combinePeTables" in record, false);
  assert.equal(record.peTableDescription, "");
  assert.equal(summarisePe(record).total, 20);
  const legacy = normaliseRecord({ peRows: record.peRows });
  assert.deepEqual(legacy.additionalPeTables, []);
  assert.equal(summarisePe(legacy).total, 20);
  assert.equal(peTableTitle("4.0", 0, "Zone A"), "Jadual 4.1 : Pengiraan Penduduk Setara (Zone A)");
  assert.equal(peTableTitle("3.0", 1, "Zone B"), "Jadual 3.2 : Pengiraan Penduduk Setara (Zone B)");
});

test("PE remarks survive JSON round trips without changing calculations", () => {
  const record = createBlankRecord();
  record.peRows = [{ premisesId: "school-day-student", quantity: "100", remarks: "Bilik Darjah" }];
  record.existingPeEnabled = "yes";
  record.existingPeRows = [{ premisesId: "school-day-student", quantity: "50", remarks: "Blok lama" }];
  const restored = normaliseRecord(JSON.parse(JSON.stringify(record)));
  const summary = summarisePe(restored);
  assert.equal(summary.rows[0].remarks, "Bilik Darjah");
  assert.equal(summary.rows[0].subtotal, 20);
  assert.equal(summary.existingRows[0].remarks, "Blok lama");
  assert.equal(summary.existingRows[0].subtotal, 10);
  assert.equal(normaliseRecord({ peRows: [{ premisesId: "school-day-student" }] }).peRows[0].remarks, "");
});

test("existing PE is calculated but only included in total when selected", () => {
  const record = createBlankRecord();
  record.peRows = [
    { premisesId: "school-day-student", quantity: "100" }
  ];
  record.existingPeEnabled = "yes";
  record.existingPeRows = [
    { premisesId: "school-day-student", quantity: "50" }
  ];

  const excluded = summarisePe(record);
  assert.equal(excluded.subtotal, 20);
  assert.equal(excluded.existingSubtotal, 10);
  assert.equal(excluded.includedExistingSubtotal, 0);
  assert.equal(excluded.total, 20);

  record.includeExistingPeInTotal = "yes";
  const included = summarisePe(record);
  assert.equal(included.includedExistingSubtotal, 10);
  assert.equal(included.total, 30);
});

test("PE subtotal is calculated from selected MSIG rate and rounded up", () => {
  const record = createBlankRecord();
  record.peRows = [
    { premisesId: "school-day-student", quantity: "12", rate: "9" }
  ];

  const result = summarisePe(record);
  assert.equal(result.rows[0].rate, "0.2");
  assert.ok(Math.abs(result.rows[0].rawSubtotal - 2.4) < 0.000001);
  assert.equal(result.rows[0].subtotal, 3);
  assert.equal(result.total, 3);
});

test("PE quantity for 100m2 gross area categories uses full area before rounding", () => {
  const record = createBlankRecord();
  record.peRows = [
    { premisesId: "others-100m2", quantity: "532" }
  ];

  const result = summarisePe(record);
  assert.equal(result.rows[0].rate, "3");
  assert.equal(result.rows[0].unit, "100m2 gross area");
  assert.equal(result.rows[0].quantityDivisor, 100);
  assert.ok(Math.abs(result.rows[0].rawSubtotal - 15.96) < 0.000001);
  assert.equal(result.rows[0].subtotal, 16);
  assert.equal(result.subtotal, 16);
  assert.equal(result.total, 16);
});

test("preliminary design is calculated automatically from total PE and the fixed exponent", () => {
  const record = createBlankRecord();
  record.peRows = [
    { premisesId: "school-day-student", quantity: "400" }
  ];

  const result = calculatePreliminaryDesign(record);
  assert.equal(result.pe, 80);
  assert.equal(result.exponent, -0.11);
  assert.equal(result.populationThousands, 0.08);
  assert.ok(Math.abs(result.adwfLps - 0.1388888889) < 0.000001);
  assert.ok(Math.abs(result.peakFlowFactor - 4.4889) < 0.001);
  assert.ok(Math.abs(result.designPeakFlowLps - 0.6235) < 0.001);
});

test("import normalisation preserves expected fields and drops unrelated values", () => {
  const imported = normaliseRecord({
    control: { documentReference: "IWK/ABC" },
    cover: { projectTitle: "Projek A", reportCode: "SWA-C", extraField: "ignore" },
    criteria: [
      { item: "Jenis paip", value: "VC", unit: "" },
      { item: "Faktor aliran puncak (peak flow)", value: "lama", unit: "" }
    ],
    peRows: [{ premises: "Sekolah", quantity: 10, rate: 9 }],
    existingPeEnabled: "yes",
    existingPeRows: [{ premises: "Sekolah", quantity: 20, rate: 1, unit: "katil" }],
    includeExistingPeInTotal: "yes",
    unknown: "ignore"
  });

  assert.equal(imported.cover.projectTitle, "Projek A");
  assert.equal(imported.cover.reportCode, "SWA-C");
  assert.equal(imported.control.documentReference, "IWK/ABC");
  assert.equal("extraField" in imported.cover, false);
  assert.equal("unknown" in imported, false);
  assert.equal(imported.criteria.length, 1);
  assert.equal(imported.criteria[0].item, "Jenis paip");
  assert.equal(imported.peRows[0].quantity, "10");
  assert.equal(imported.peRows[0].premisesId, "school-day-student");
  assert.equal(imported.peRows[0].rate, "0.2");
  assert.equal(imported.peRows[0].unit, "student");
  assert.equal(imported.existingPeEnabled, "yes");
  assert.equal(imported.existingPeRows[0].unit, "student");
  assert.equal(imported.includeExistingPeInTotal, "yes");
  assert.equal(imported.design.peakFactorCoefficient, "3.4");
});

test("UR20A and other submission stages preserve IWK references", () => {
  const ur20a = normaliseRecord({
    control: { documentReference: "IWK/UR20A/01" },
    cover: { reportCode: "UR20A" }
  });
  const pdc = normaliseRecord({
    control: { documentReference: "IWK/PDC/01", submissionNumber: "2" },
    cover: { reportCode: "PDC1 Pelan Perancangan" }
  });

  assert.equal(ur20a.control.documentReference, "IWK/UR20A/01");
  assert.equal(pdc.control.documentReference, "IWK/PDC/01");
  assert.equal(pdc.control.submissionNumber, "2");
});

test("legacy Rayuan records migrate to IWK and use the fixed report title", () => {
  const record = normaliseRecord({
    cover: { reportCode: "Rayuan", reportTitle: "Custom legacy title" },
    control: { documentReference: "IWK/RAYUAN/01" }
  });
  assert.equal(record.cover.reportCode, "Rayuan Teknikal IWK");
  assert.equal(record.cover.reportTitle, "LAPORAN KEJURUTERAAN SISTEM PEMBETUNGAN");
  assert.equal(record.control.documentReference, "IWK/RAYUAN/01");
});

test("both technical appeal stages require appeal text only when section 6 is included", () => {
  for (const code of ["Rayuan Teknikal IWK", "Rayuan Teknikal SPAN"]) {
    const record = normaliseRecord({ cover: { reportCode: code } });
    assert.equal(record.cover.reportCode, code);
    assert.equal(isAppealSubmission(code), true);
    assert.equal(proposalSectionTitle(code), "RAYUAN DAN CADANGAN SISTEM RAWATAN KUMBAHAN PROJEK");
    assert.ok(requiredFieldsMissing(record).includes("Rayuan"));
    record.narrative.appeal = "Justifikasi rayuan";
    assert.equal(normaliseRecord(JSON.parse(JSON.stringify(record))).narrative.appeal, "Justifikasi rayuan");
    assert.equal(requiredFieldsMissing(record).includes("Rayuan"), false);
    record.narrative.appeal = "";
    record.contentsSections.find((section) => section.id === "6.0").enabled = "no";
    assert.equal(requiredFieldsMissing(record).includes("Rayuan"), false);
  }
  assert.equal(isAppealSubmission("UR20A"), false);
  assert.equal(proposalSectionTitle("UR20A"), "CADANGAN SISTEM RAWATAN KUMBAHAN PROJEK");
  assert.equal(requiredFieldsMissing(createBlankRecord()).includes("Rayuan"), false);
});

test("excluded editor panels close and renumber, then restore without losing narrative", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const record = createBlankRecord();
  record.cover.reportCode = "Rayuan Teknikal IWK";
  record.narrative.introductionAdditional = "Existing introduction";
  const panels = record.contentsSections.map((section) => {
    const summary = { textContent: `${section.number} ${section.title}` };
    return { dataset: { editorSection: section.id }, open: true, hidden: false,
      querySelector: () => summary };
  });
  const context = { record, editor: { querySelectorAll: () => panels },
    isAppealSubmission, proposalSectionTitle, syncAppealFields: () => {}, syncPeTableCaptions: () => {} };
  const syncCode = app.slice(app.indexOf("function syncContentSectionNumbers()"), app.indexOf("function activeContentsSections()"));
  const figureCode = app.slice(app.indexOf("function figureSectionLabel(id)"), app.indexOf("function renderFigureEditors()"));
  record.contentsSections[0].enabled = "no";
  runInNewContext(`${syncCode}\n${figureCode}\nsyncContentSectionNumbers();`, context);
  assert.equal(panels[0].hidden, true);
  assert.equal(panels[0].open, false);
  assert.match(panels[1].querySelector().textContent, /^1\.0 /);
  assert.match(panels[5].querySelector().textContent, /^5\.0 Rayuan/);
  assert.equal(runInNewContext('figureSectionLabel("6.1")', context), "5.1");
  assert.equal(runInNewContext('figureSectionLabel("6.0")', context), "5.2");
  record.contentsSections[0].enabled = "yes";
  runInNewContext("syncContentSectionNumbers();", context);
  assert.equal(panels[0].hidden, false);
  assert.match(panels[1].querySelector().textContent, /^2\.0 /);
  assert.equal(record.narrative.introductionAdditional, "Existing introduction");
  assert.equal(runInNewContext('figureSectionLabel("6.0")', context), "6.2");
});

test("export filenames preserve project-copy wording while removing invalid Windows characters", () => {
  assert.equal(safeFileStem("Sekolah Demo - UR20A"), "Sekolah Demo - UR20A");
  assert.equal(safeFileStem(" Sekolah: Demo / UR20A? "), "Sekolah- Demo - UR20A-");
  assert.equal(safeFileStem(""), "record");
});

test("print readiness reports missing manually controlled core fields", () => {
  const missing = requiredFieldsMissing(createBlankRecord());
  assert.ok(missing.includes("Tajuk projek"));
  assert.ok(missing.includes("Cadangan sistem rawatan"));
  assert.ok(missing.includes("Output pengiraan hidraulik"));
  assert.ok(missing.includes("Formula hidraulik"));
  assert.equal(missing.includes("Pengenalan"), false);
});

test("excluded report sections do not require their section-specific inputs", () => {
  const record = createBlankRecord();
  record.contentsSections = record.contentsSections.map((section) =>
    ["2.0", "5.0", "6.0", "8.0"].includes(section.id) ? { ...section, enabled: "no" } : section
  );

  const missing = requiredFieldsMissing(record);
  assert.equal(missing.includes("Objektif"), false);
  assert.equal(missing.includes("Sejarah tapak dan sistem sedia ada"), false);
  assert.equal(missing.includes("Cadangan sistem rawatan"), false);
  assert.equal(missing.includes("Output pengiraan hidraulik"), false);
  assert.equal(missing.includes("Formula hidraulik"), false);
});

test("template credit is labelled screen-only and suppressed in print styling", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
  const printCss = css.slice(css.indexOf("@media print"));

  assert.match(html, /Hafize \| Version 1\.0\.28/);
  assert.match(html, /template-credit screen-only/);
  assert.equal(
    html.includes("is visible in the template interface only and will not be printed in the PDF"),
    false
  );
  assert.match(printCss, /\.screen-only\s*\{[\s\S]*?display:\s*none\s*!important/);
});

test("print layout protects headings and paragraphs from orphaned page breaks", async () => {
  const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
  const printCss = css.slice(css.indexOf("@media print"));

  assert.match(printCss, /\.report-section\s*\{[\s\S]*?break-inside:\s*avoid-page/);
  assert.match(printCss, /\.report-section h2,[\s\S]*?break-after:\s*avoid/);
  assert.match(printCss, /\.report-section p,[\s\S]*?break-inside:\s*avoid-page/);
});

test("browser scripts remain compatible with static web hosting under a nested route", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const modelPosition = html.indexOf('<script src="./src/report-model.js?v=1.0.28"></script>');
  const appPosition = html.indexOf('<script src="./src/app.js?v=1.0.28"></script>');

  assert.equal(html.includes('type="module"'), false);
  assert.match(html, /<link rel="stylesheet" href="\.\/src\/styles\.css\?v=1\.0\.28">/);
  assert.ok(modelPosition >= 0);
  assert.ok(appPosition > modelPosition);
});

test("changelog records the current MSIG PE update and retained password gate", async () => {
  const changelog = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");

  assert.match(changelog, /## 1\.0\.11 - 2026-09-29/);
  assert.match(changelog, /New project copy name - ddmmyy - Report code/);
  assert.match(changelog, /Save as PDF suggested names/);
  assert.match(changelog, /## 1\.0\.10 - 2026-09-29/);
  assert.match(changelog, /full gross area in m2/);
  assert.match(changelog, /Rounded PE subtotals and totals up/);
  assert.match(changelog, /## 1\.0\.9 - 2026-06-17/);
  assert.match(changelog, /MSIG Vol 1 Planning Principle and Tools\.pdf/);
  assert.match(changelog, /Table 3-1: PE for Various Premises\/Establishments/);
  assert.match(changelog, /default password `pendksi1`/);
  assert.match(changelog, /Removed the Word export button/);
});

test("MSIG hydraulic choices are restricted to the three permitted formula options", () => {
  assert.deepEqual(Object.keys(HYDRAULIC_FORMULAS), [
    "colebrook",
    "hazen-williams",
    "manning"
  ]);
  const imported = normaliseRecord({
    hydraulic: {
      calculationSource: "mits",
      formulaIds: ["manning", "not-allowed", "colebrook", "manning"],
      sourceReference: "old file reference",
      notes: "old notes"
    }
  });
  assert.equal(imported.hydraulic.calculationSource, "mits");
  assert.equal(imported.hydraulic.formulaId, "manning");
  assert.equal("formulaIds" in imported.hydraulic, false);
  assert.equal("sourceReference" in imported.hydraulic, false);
  assert.equal("notes" in imported.hydraulic, false);
  assert.match(HYDRAULIC_FORMULAS.colebrook.equation, /√\(2 g D S\)/);
  assert.match(HYDRAULIC_FORMULAS.colebrook.basis, /MSIG Volume III menyatakan/);
});

test("revised form provides project-copy storage and hydraulic controls", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
  const pemilikLogo = await readFile(new URL("../assets/pemilik.png", import.meta.url));
  const jkrLogo = await readFile(new URL("../assets/jkr.png", import.meta.url));

  assert.match(html, /IWK Report Template \| Printable A4 Report Builder/);
  assert.match(html, /<h1>IWK <span>Report Template<\/span><\/h1>/);
  assert.match(html, /class="auth-locked"/);
  assert.match(html, /id="passwordGate"/);
  assert.match(html, /id="appPassword"/);
  assert.equal(html.includes("UR20A <span>Report Template</span>"), false);
  assert.equal(html.includes("<details open>"), false);
  assert.equal(html.includes("Hydraulic sewer schedule"), false);
  assert.equal(html.includes('data-field="narrative.introduction"'), false);
  assert.equal(html.includes('data-field="narrative.criteriaBasis"'), false);
  assert.equal(html.includes('data-simple-field="peBasis"'), false);
  assert.equal(html.includes('data-field="narrative.hydraulicBasis"'), false);
  assert.equal(html.includes('data-field="control.revision"'), false);
  assert.equal(html.includes('data-field="control.status"'), false);
  assert.equal(html.includes('id="addHydraulicFormula"'), false);
  assert.equal(html.includes("Add selected formula"), false);
  assert.equal(html.includes("Output file / appendix reference"), false);
  assert.equal(html.includes("Hydraulic notes"), false);
  assert.equal(html.includes('data-hydraulic-field="sourceReference"'), false);
  assert.equal(html.includes('data-hydraulic-field="notes"'), false);
  assert.equal(html.includes("preliminaryEditor"), false);
  assert.equal(
    html.includes("Insert the prepared attachment immediately behind this separator page."),
    false
  );
  assert.match(html, /Computer software \(MiTS\)/);
  assert.match(html, /Colebrook-White/);
  assert.match(html, /Hazen-Williams/);
  assert.match(html, /Manning/);
  assert.match(html, /Select formula/);
  assert.match(html, /Select one formula only/);
  assert.match(html, /data-site-field="introductionType"/);
  assert.match(html, /data-site-field="lotNumber"/);
  assert.match(html, /data-site-field="district"/);
  assert.match(html, /data-site-field="mukim"/);
  assert.match(html, /data-site-field="existingSchoolName"/);
  assert.match(html, /data-field="narrative.introductionAdditional"/);
  assert.match(html, /Ir\. Dr\. ZURAIDA BINTI ZAINI RIJAL/);
  assert.match(html, /placeholder="CF11003"/);
  assert.equal(html.includes("Logo pemilik projek"), false);
  assert.equal(html.includes("Logo pengurus projek"), false);
  assert.equal(html.includes("Logo pasukan rekabentuk"), false);
  assert.equal(html.includes("data-logo"), false);
  assert.equal(html.includes("data-clear-logo"), false);
  assert.ok(pemilikLogo.length > 1000);
  assert.ok(jkrLogo.length > 1000);
  assert.match(html, /<summary>New Project<\/summary>/);
  assert.match(html, /<summary>Open Saved Project<\/summary>/);
  assert.match(html, /Multiple users can use the same web link/);
  assert.equal(html.includes("Inputs autosave only on this PC"), false);
  assert.match(html, /id="saveProjectCopy"/);
  assert.match(html, /id="openProjectCopy"/);
  assert.match(html, /data-site-field="existingSystemStatus"/);
  assert.match(html, /data-design-field="peakFactorCoefficient"/);
  assert.match(html, /id="contentsSectionsEditor"/);
  assert.match(html, /id="existingPeEditor"/);
  assert.match(html, /data-add="existingPeRows"/);
  assert.match(html, /data-simple-field="existingPeEnabled"/);
  assert.match(html, /data-simple-field="includeExistingPeInTotal"/);
  assert.match(html, /id="existingPeFields"/);
  assert.match(html, /Qty \/ Area/);
  assert.match(html, /full gross area in m2/);
  assert.equal(html.includes('id="exportWord"'), false);
  assert.equal(html.includes("Manual subtotal"), false);
  assert.equal(html.includes("MSIG unit"), false);
  assert.equal(html.includes('id="msigPeUnits"'), false);
  assert.equal(html.includes('data-field="contentsSections.number"'), false);
  assert.match(html, /Rujukan IWK/);
  assert.match(html, /Submission ke-/);
  assert.match(html, /PDC2 Paip Retikulasi/);
  assert.match(app, /Reka bentuk sistem pembetungan adalah berdasarkan kepada garis panduan/);
  assert.match(app, /Kiraan Penduduk Setara \(PE\) menggunakan Table 3-1/);
  assert.match(app, /Rujuk lembaran lampiran kiraan yang disertakan secara/);
  assert.match(app, /REGISTRATION_PREFIX = "No\. Pendaftaran LJM :"/);
  assert.match(app, /HARDCODED_LOGOS/);
  assert.match(app, /projectOwner:\s*"\.\/assets\/pemilik\.png"/);
  assert.match(app, /projectManager:\s*"\.\/assets\/jkr\.png"/);
  assert.match(app, /designTeam:\s*"\.\/assets\/jkr\.png"/);
  assert.equal(app.includes("FileReader"), true);
  assert.equal(app.includes("storeLogo"), false);
  assert.match(app, /syncContentSectionNumbers/);
  assert.match(app, /contentSectionNumberField/);
  assert.match(app, /paginateRenderedBody/);
  assert.match(app, /createBodyPage/);
  assert.match(app, /pageFooter/);
  assert.match(app, /body-page-draft/);
  assert.equal(app.includes("Muka Surat"), false);
  assert.match(app, /String\(pageNumber\)/);
  assert.match(app, /clearAppendixPageNumbers/);
  assert.match(app, /page\.removeAttribute\("data-page-number"\)/);
  assert.match(app, /paginationReady/);
  assert.match(app, /await renderReport\(\)/);
  assert.match(app, /updateContentsPageNumbers/);
  assert.match(app, /contents-page-number/);
  assert.match(app, /dataReportSectionId|reportSectionId/);
  assert.match(app, /installDetailsFooterControls/);
  assert.match(app, /data-close-details/);
  assert.match(app, /Start a blank IWK working draft/);
  assert.match(app, /valid IWK template record/);
  assert.match(app, /projectCopyNameWithReportCode/);
  assert.match(app, /function compactDateStamp/);
  assert.match(app, /function stripExportNameSuffix/);
  assert.match(app, /\[base, compactDateStamp\(\), reportCode\]\.filter\(Boolean\)\.join\(" - "\)/);
  assert.match(app, /APP_PASSWORD = "pendksi1"/);
  assert.match(app, /installPasswordGate/);
  assert.match(app, /sessionStorage\.setItem\(APP_META\.authKey, "unlocked"\)/);
  assert.match(app, /PE_PREMISES_OPTIONS/);
  assert.match(app, /Kuantiti \/ Keluasan/);
  assert.match(app, /Select MSIG premise/);
  assert.match(app, /peRateLabel/);
  assert.match(app, /existingPeEnabled/);
  assert.match(app, /existingFields\.hidden/);
  assert.match(app, /existingRows/);
  assert.match(app, /PE sedia ada diambil kira/);
  assert.equal(app.includes("exportWordDocument"), false);
  assert.equal(app.includes("application/msword"), false);
  assert.equal(app.includes(".doc`"), false);
  assert.equal(app.includes("inlineReportImages"), false);
  assert.match(app, /formulaChoice\.addEventListener\("change"/);
  assert.match(app, /Tapak cadangan projek ini terletak di atas/);
  assert.match(app, /sebahagian/);
  assert.match(app, /Asas dan aplikasi/);
  assert.match(app, /Perincian kiraan hidraulik disediakan menggunakan/);
  assert.equal(app.includes("Asas kerja: MSIG Volume III"), false);
  assert.equal(app.includes("sqrt"), false);
  assert.match(app, /mathRoot/);
  assert.match(app, /Reka bentuk pembetungan projek ini menggunakan formula/);
  assert.equal(
    app.includes("Perincian setiap formula disertakan sebagai helaian berasingan dalam PDF ini."),
    false
  );
  assert.equal(
    app.includes("Setiap lampiran berikut mempunyai muka pemisah tersendiri di dalam laporan ini."),
    false
  );
  assert.equal(app.includes("Working reference: Malaysian Sewerage Industry Guidelines"), false);
  assert.equal(app.includes("Calculation output reference"), false);
  assert.equal(app.includes("renderAppendixSummaryPage"), false);
  assert.match(app, /renderHydraulic\(body, config\);[\s\S]*?renderAppendixSummary\(body, config\);/);
  assert.equal(app.includes("renderFormulaPages"), false);
  assert.match(app, /body\.append\(renderFormulaDetail\(formula\)\)/);
  assert.match(app, /mathFraction/);
  assert.match(app, /calculationStep/);
  assert.match(app, /node\("sup", "", "-0\.11"\)/);
  assert.match(app, /mathFraction\(mathGroup\("k", node\("sub", "", "s"\)\), "3\.7 D"\)/);
  assert.match(app, /node\("strong", "", projectTitle\)/);
  assert.match(app, /node\("strong", "", client\)/);
  assert.match(app, /link\.download = `\$\{projectCopyFileStem\(\)\}\.json`/);
  assert.match(app, /document\.title = projectCopyFileStem\(\)/);
  assert.match(app, /window\.print\(\)/);
  assert.match(css, /\.appendix-line\s*\{[\s\S]*?grid-template-columns:\s*30mm 1fr/);
  assert.match(css, /\.formula-equation\s*\{[\s\S]*?justify-content:\s*center/);
  assert.match(css, /\.math-fraction\s*\{[\s\S]*?flex-direction:\s*column/);
  assert.match(css, /\.math-root\s*\{/);
  assert.equal(css.includes("background: #eef0f0"), false);
  assert.match(css, /\.certification p\s*\{[\s\S]*?color:\s*#426b8a/);
  assert.match(css, /\.signature-line\s*\{[\s\S]*?margin:\s*8mm auto 2\.5mm/);
  assert.match(css, /\.report-subtext-list\s*\{/);
  assert.match(css, /\.header-actions \.file-action\s*\{[\s\S]*?margin-top:\s*0/);
  assert.match(css, /\.contents-list-heading\s*\{/);
  assert.match(css, /\.contents-page-number\s*\{[\s\S]*?text-align:\s*right/);
  assert.match(css, /\.auto-section-number\s*\{/);
  assert.match(css, /\.details-bottom-actions\s*\{/);
  assert.match(css, /\.details-close-button\s*\{/);
  assert.match(css, /body\.auth-locked \.app-header,[\s\S]*?body\.auth-locked \.studio\s*\{[\s\S]*?display:\s*none/);
  assert.match(css, /\.password-gate\s*\{/);
  assert.match(css, /\.pe-table-title\s*\{/);
  assert.match(css, /\.pe-subtotal td\s*\{/);
  assert.match(css, /\.readonly-cell\s*\{/);
  assert.match(css, /\.print-page\s*\{[\s\S]*?height:\s*297mm/);
  assert.match(css, /@page\s*\{[\s\S]*?margin:\s*0/);
  assert.match(css, /@media print[\s\S]*?\.print-page\s*\{[\s\S]*?width:\s*210mm[\s\S]*?height:\s*297mm/);
  assert.match(css, /\.body-page-draft\s*\{[\s\S]*?visibility:\s*hidden/);
  assert.match(css, /\.page-footer\s*\{[\s\S]*?position:\s*absolute/);
  assert.match(css, /\.page-content\s*\{/);
  assert.equal(css.includes(".logo-input-row"), false);
  assert.equal(css.includes(".logo-placeholder"), false);
  assert.equal(css.includes(".report-document::before"), false);
  assert.equal(css.includes("outline-offset: -7mm"), false);
});
