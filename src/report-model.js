(() => {
const APP_META = Object.freeze({
  appName: "IWK Report Template",
  documentName: "Laporan Kejuruteraan Sistem Pembetungan",
  credit: "Hafize | Version 1.0.28",
  storageKey: "swa-c-report-template-draft-v1",
  historyKey: "swa-c-report-template-history-v1",
  projectLibraryKey: "ur20a-report-template-project-library-v1",
  activeProjectKey: "ur20a-report-template-active-project-v1",
  authKey: "ur20a-report-template-auth-v1"
});

const REPORT_SECTIONS = Object.freeze([
  ["1.0", "PENGENALAN"],
  ["2.0", "OBJEKTIF"],
  ["3.0", "KRITERIA REKABENTUK"],
  ["4.0", "PENGIRAAN PENDUDUK SETARA (PE)"],
  ["5.0", "SEJARAH TAPAK DAN SISTEM KUMBAHAN SEDIA ADA"],
  ["6.0", "CADANGAN SISTEM RAWATAN KUMBAHAN PROJEK"],
  ["7.0", "PENGIRAAN REKABENTUK AWALAN"],
  ["8.0", "FORMULA HIDRAULIK"],
  ["9.0", "LAMPIRAN"]
]);

const REPORT_CODE_OPTIONS = Object.freeze([
  "Rayuan Teknikal IWK",
  "Rayuan Teknikal SPAN",
  "UR20A",
  "SWA-P",
  "SWA-D",
  "SWA-C",
  "PDC1 Pelan Perancangan",
  "PDC2 Paip Retikulasi"
]);

const defaultContentsSections = REPORT_SECTIONS.map(([number, title]) => ({
  id: number,
  number,
  title,
  enabled: "yes",
  content: ""
}));

const FIXED_CRITERIA = Object.freeze([
  Object.freeze({ item: "Aliran purata air harian per kapita", value: "210", unit: "liter/hari" }),
  Object.freeze({ item: "Halaju aliran minimum", value: "0.8", unit: "m/s" }),
  Object.freeze({ item: "Halaju aliran maksimum", value: "4.0", unit: "m/s" })
]);

const defaultCriteria = [
  ["Jarak lurang maksimum", "", "m"],
  ["Jenis dan diameter paip", "", ""]
];

const defaultAppendices = [
  ["A", "Pelan Susunatur Sistem Pembetungan", ""],
  ["B", "Kiraan Hidraulik Pembetungan", ""],
  ["C", "Surat / Keputusan Pihak Berkuasa", ""]
];

const PE_PREMISES_OPTIONS = Object.freeze([
  Object.freeze({ id: "residential-unit", premises: "Residential", rate: "4", unit: "residential unit" }),
  Object.freeze({
    id: "residential-small-450",
    premises: "Residential units smaller than 700 sq. ft - <= 450 sq. ft",
    rate: "2",
    unit: "residential unit"
  }),
  Object.freeze({
    id: "residential-small-451-699",
    premises: "Residential units smaller than 700 sq. ft - 451 to 699 sq. ft",
    rate: "3",
    unit: "residential unit"
  }),
  Object.freeze({
    id: "factory-staff",
    premises: "Factories (excluding process water)",
    rate: "0.3",
    unit: "staff"
  }),
  Object.freeze({
    id: "hospital-in-patient-bed",
    premises: "Hospitals - with in-patient facilities",
    rate: "5",
    unit: "bed"
  }),
  Object.freeze({
    id: "hospital-without-in-patient-100m2",
    premises: "Hospitals - without in-patient facilities",
    rate: "3",
    unit: "100 m2"
  }),
  Object.freeze({
    id: "school-day-student",
    premises: "Schools / Educational Institutions - Day School / Institutions",
    rate: "0.2",
    unit: "student",
    aliases: Object.freeze(["Sekolah"])
  }),
  Object.freeze({
    id: "school-fully-residential-student",
    premises: "Schools / Educational Institutions - Fully Residential",
    rate: "1",
    unit: "student"
  }),
  Object.freeze({
    id: "school-partial-residential-student",
    premises: "Schools / Educational Institutions - Partial Residential (residential student)",
    rate: "1",
    unit: "residential student"
  }),
  Object.freeze({
    id: "school-partial-non-residential-student",
    premises: "Schools / Educational Institutions - Partial Residential (non-residential student)",
    rate: "0.2",
    unit: "non-residential student"
  }),
  Object.freeze({
    id: "aged-care-bed",
    premises: "Aged Care / Nursing Home / Rehab Care",
    rate: "1",
    unit: "bed"
  }),
  Object.freeze({
    id: "workers-quarters-bed",
    premises: "Workers Quarters / Dormitory / Construction Site (Specifically Planned / Designated)",
    rate: "1",
    unit: "bed"
  }),
  Object.freeze({
    id: "religious-person",
    premises: "Mosque / Church / Temple",
    rate: "0.2",
    unit: "person"
  }),
  Object.freeze({ id: "prison-person", premises: "Prison", rate: "1", unit: "person" }),
  Object.freeze({
    id: "public-utility-water-closet",
    premises: "Public Utility Works: TNB substations, Water Treatment Plant, Sewage Treatment Plant (STP)",
    rate: "15",
    unit: "water closet"
  }),
  Object.freeze({
    id: "hotel-with-dining-laundry-room",
    premises: "Hotel - With dining & laundry facilities",
    rate: "4",
    unit: "room"
  }),
  Object.freeze({
    id: "hotel-without-dining-laundry-room",
    premises: "Hotel - Without dining & laundry facilities",
    rate: "3",
    unit: "room"
  }),
  Object.freeze({ id: "market-wet-stall", premises: "Market - Wet Type", rate: "3", unit: "stall" }),
  Object.freeze({ id: "market-dry-stall", premises: "Market - Dry Type", rate: "1", unit: "stall" }),
  Object.freeze({ id: "clinic-100m2", premises: "Clinic", rate: "3", unit: "100m2 gross area" }),
  Object.freeze({
    id: "transport-hub-with-facilities-water-closet",
    premises: "Petrol Kiosks / Service Stations / Bus Terminals / Taxi Terminal / Train Terminals and similar transportation hubs - With facilities (restaurant, mart, others)",
    rate: "25",
    unit: "water closet"
  }),
  Object.freeze({
    id: "transport-hub-without-facilities-water-closet",
    premises: "Petrol Kiosks / Service Stations / Bus Terminals / Taxi Terminal / Train Terminals and similar transportation hubs - Without facilities",
    rate: "15",
    unit: "water closet"
  }),
  Object.freeze({ id: "warehouse-water-closet", premises: "Warehouse", rate: "15", unit: "water closet" }),
  Object.freeze({ id: "stadium-person", premises: "Stadium", rate: "0.2", unit: "person" }),
  Object.freeze({
    id: "swimming-pool-sports-complex-person",
    premises: "Swimming Pool / Sports Complex",
    rate: "0.5",
    unit: "person"
  }),
  Object.freeze({ id: "public-toilet-water-closet", premises: "Public Toilet", rate: "15", unit: "water closet" }),
  Object.freeze({
    id: "camp-site-with-facilities-water-closet",
    premises: "Camp Site - With facilities",
    rate: "25",
    unit: "water closet"
  }),
  Object.freeze({
    id: "camp-site-without-facilities-water-closet",
    premises: "Camp Site - Without facilities",
    rate: "15",
    unit: "water closet"
  }),
  Object.freeze({ id: "rv-camp-site-water-closet", premises: "RV Camp Site", rate: "35", unit: "water closet" }),
  Object.freeze({ id: "airport-passenger", premises: "Airport - Passenger", rate: "0.2", unit: "passenger" }),
  Object.freeze({ id: "airport-employee", premises: "Airport - Employee", rate: "0.3", unit: "employee" }),
  Object.freeze({ id: "laundry-machine", premises: "Laundry", rate: "10", unit: "machine" }),
  Object.freeze({
    id: "golf-course-with-facilities-water-closet",
    premises: "Golf Course - With facilities (restaurant, mart, others)",
    rate: "25",
    unit: "water closet"
  }),
  Object.freeze({
    id: "golf-course-without-facilities-water-closet",
    premises: "Golf Course - Without facilities",
    rate: "15",
    unit: "water closet"
  }),
  Object.freeze({
    id: "highway-rr-water-closet",
    premises: "Highway - With rest and relaxation (R & R) facilities",
    rate: "35",
    unit: "water closet"
  }),
  Object.freeze({
    id: "highway-lay-by-water-closet",
    premises: "Highway - Lay-by",
    rate: "15",
    unit: "water closet"
  }),
  Object.freeze({
    id: "others-100m2",
    premises: "Others (Offices, Shopping Complex, Entertainment / Recreational Centres, Restaurants, Cafeteria, Theatres)",
    rate: "3",
    unit: "100m2 gross area"
  })
]);

const HYDRAULIC_FORMULAS = Object.freeze({
  colebrook: Object.freeze({
    id: "colebrook",
    label: "Colebrook-White",
    equation:
      "V = -2 √(2 g D S) log10 [ ks / (3.7 D) + 2.51 ν / (D √(2 g D S)) ]",
    variables: Object.freeze([
      ["V", "flow velocity (m/s)"],
      ["g", "gravitational acceleration (m/s2)"],
      ["D", "internal pipe diameter (m)"],
      ["S", "hydraulic gradient"],
      ["ks", "equivalent pipe roughness (m)"],
      ["ν", "kinematic viscosity of fluid (m2/s)"]
    ]),
    basis:
      "MSIG Volume III menyatakan bahawa persamaan Colebrook-White dianggap memberikan keputusan yang paling tepat untuk reka bentuk hidraulik.",
    coefficient:
      "Nilai ks hendaklah dipilih berdasarkan bahan paip dan keadaan paip yang disahkan untuk reka bentuk."
  }),
  "hazen-williams": Object.freeze({
    id: "hazen-williams",
    label: "Hazen-Williams",
    equation: "V = 0.849 C R^0.63 S^0.54",
    variables: Object.freeze([
      ["V", "flow velocity (m/s)"],
      ["C", "Hazen-Williams coefficient"],
      ["R", "hydraulic radius (m)"],
      ["S", "hydraulic gradient"]
    ]),
    basis:
      "MSIG Volume III membenarkan persamaan Hazen-Williams sebagai formula hidraulik alternatif yang lebih mudah digunakan.",
    coefficient:
      "Nilai C hendaklah dipilih berdasarkan jenis paip yang disahkan dan disemak sebelum penyerahan."
  }),
  manning: Object.freeze({
    id: "manning",
    label: "Manning",
    equation: "V = (1 / n) R^(2/3) S^(1/2)",
    variables: Object.freeze([
      ["V", "flow velocity (m/s)"],
      ["n", "Manning roughness coefficient"],
      ["R", "hydraulic radius (m)"],
      ["S", "hydraulic gradient"]
    ]),
    basis:
      "MSIG Volume III membenarkan persamaan Manning sebagai formula hidraulik alternatif yang lebih mudah digunakan.",
    coefficient:
      "Nilai n hendaklah dipilih berdasarkan bahan paip dan keadaan paip yang disahkan untuk reka bentuk."
  })
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function safeFileStem(value) {
  return (
    text(value || "record")
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/[. ]+$/g, "")
      .replace(/\s+/g, " ")
      .slice(0, 120)
      .trim() || "record"
  );
}

function figureLabel(sectionId, index, count) {
  const number = sectionId.replace(/\.0$/, "");
  return `Rajah ${number}${count > 1 ? `.${index + 1}` : ""}`;
}

function isAppealSubmission(code) {
  return ["Rayuan Teknikal IWK", "Rayuan Teknikal SPAN"].includes(code);
}

function proposalSectionTitle(code) {
  return isAppealSubmission(code)
    ? "RAYUAN DAN CADANGAN SISTEM RAWATAN KUMBAHAN PROJEK"
    : "CADANGAN SISTEM RAWATAN KUMBAHAN PROJEK";
}

function plainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function numeric(value) {
  if (text(value).trim() === "") {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function createBlankRecord() {
  return {
    figures: { "1.0": [], "5.0": [], "6.0": [], "6.1": [] },
    control: {
      reportDate: "",
      documentReference: "",
      submissionNumber: ""
    },
    cover: {
      projectTitle: "",
      client: "",
      reportTitle: "LAPORAN KEJURUTERAAN SISTEM PEMBETUNGAN",
      reportCode: "UR20A",
      certificationStatement:
        "SAYA DENGAN INI MENGESAHKAN BAHAWA REKABENTUK INI TELAH DILAKSANAKAN MENGIKUT AMALAN KEJURUTERAAN TERBAIK DAN SAYA MENGAMBIL SEPENUHNYA TANGGUNGJAWAB KE ATAS REKABENTUK TERSEBUT DAN PELAKSANAAN YANG TERATUR.",
      certifierName: "Ir. Dr. ZURAIDA BINTI ZAINI RIJAL",
      certifierRegistration: "",
      certifierRole: "",
      projectOwner: "",
      projectManager: "",
      designTeam: ""
    },
    logos: {
      projectOwner: "",
      projectManager: "",
      designTeam: ""
    },
    narrative: {
      introduction: "",
      introductionAdditional: "",
      objective: "",
      criteriaBasis: "",
      existingSystem: "",
      proposal: "",
      appeal: "",
      hydraulicBasis: ""
    },
    site: {
      existingSystemStatus: "existing",
      introductionType: "new-school",
      lotNumber: "",
      district: "",
      mukim: "",
      state: "",
      lotArea: "",
      existingSchoolName: ""
    },
    design: {
      peakFactorCoefficient: "3.4"
    },
    criteria: defaultCriteria.map(([item, value, unit]) => ({ item, value, unit })),
    peBasis: "",
    peTableName: "",
    peTableDescription: "",
    additionalPeTables: [],
    peRows: [{ premisesId: "", premises: "", quantity: "", rate: "", unit: "", remarks: "" }],
    existingPeEnabled: "no",
    existingPeRows: [{ premisesId: "", premises: "", quantity: "", rate: "", unit: "", remarks: "" }],
    includeExistingPeInTotal: "no",
    contentsSections: defaultContentsSections.map((section) => ({ ...section })),
    hydraulic: {
      calculationSource: "",
      formulaId: ""
    },
    appendices: defaultAppendices.map(([letter, title, reference]) => ({
      letter,
      title,
      reference
    }))
  };
}

function normaliseRows(rows, defaults, keys) {
  const candidates = Array.isArray(rows) && rows.length ? rows : defaults;
  return candidates.map((row) => {
    const safeRow = plainObject(row);
    return Object.fromEntries(keys.map((key) => [key, text(safeRow[key])]));
  });
}

function normaliseContentsSections(rows) {
  const candidates = Array.isArray(rows) ? rows : [];
  const standardIds = new Set(defaultContentsSections.map((section) => section.id));
  const normaliseSection = (row, index, fallback = {}) => {
    const safeRow = plainObject(row);
    return {
      id: text(safeRow.id) || text(fallback.id) || `custom-${index + 1}`,
      number: text(safeRow.number ?? fallback.number),
      title: text(safeRow.title ?? fallback.title),
      enabled: text(safeRow.enabled) === "no" ? "no" : "yes",
      content: text(safeRow.content)
    };
  };
  const byId = new Map(candidates.map((row) => [text(plainObject(row).id), row]));
  const standardSections = defaultContentsSections.map((fallback, index) =>
    normaliseSection(byId.get(fallback.id) ?? fallback, index, fallback)
  );
  const additionalSections = candidates
    .filter((row) => !standardIds.has(text(plainObject(row).id)))
    .map((row, index) => normaliseSection(row, index + standardSections.length));
  let runningNumber = 1;
  return [...standardSections, ...additionalSections].map((section) => {
    if (section.enabled === "no") {
      return { ...section, number: "" };
    }
    return { ...section, number: `${runningNumber++}.0` };
  });
}

function pePremisesOption(value) {
  const id = text(value);
  return PE_PREMISES_OPTIONS.find((option) => option.id === id) || null;
}

function pePremisesOptionByPremises(value) {
  const premises = text(value).trim().toLowerCase();
  return (
    PE_PREMISES_OPTIONS.find(
      (option) =>
        option.premises.toLowerCase() === premises ||
        (Array.isArray(option.aliases) &&
          option.aliases.some((alias) => alias.toLowerCase() === premises))
    ) || null
  );
}

function normalisePeRows(rows, defaults) {
  const candidates = Array.isArray(rows) && rows.length ? rows : defaults;
  return candidates.map((row) => {
    const safeRow = plainObject(row);
    const option = pePremisesOption(safeRow.premisesId) || pePremisesOptionByPremises(safeRow.premises);
    return {
      premisesId: option?.id || text(safeRow.premisesId),
      remarks: text(safeRow.remarks),
      premises: option?.premises || text(safeRow.premises),
      quantity: text(safeRow.quantity),
      rate: option?.rate || text(safeRow.rate),
      unit: option?.unit || text(safeRow.unit)
    };
  });
}

function peQuantityDivisor(unit) {
  const normalisedUnit = text(unit).toLowerCase().replace(/\s+/g, "");
  return normalisedUnit.startsWith("100m2") ? 100 : 1;
}

function createPeTable() {
  return {
    peTableName: "",
    peTableDescription: "",
    peRows: [{ premisesId: "", premises: "", quantity: "", rate: "", unit: "", remarks: "" }],
    existingPeEnabled: "no",
    existingPeRows: [{ premisesId: "", premises: "", quantity: "", rate: "", unit: "", remarks: "" }],
    includeExistingPeInTotal: "no"
  };
}

function normalisePeTable(value) {
  const incoming = plainObject(value);
  const defaults = createPeTable();
  return {
    peTableName: text(incoming.peTableName),
    peTableDescription: text(incoming.peTableDescription),
    peRows: normalisePeRows(incoming.peRows, defaults.peRows),
    existingPeEnabled: incoming.existingPeEnabled === "yes" ? "yes" : "no",
    existingPeRows: normalisePeRows(incoming.existingPeRows, defaults.existingPeRows),
    includeExistingPeInTotal: incoming.includeExistingPeInTotal === "yes" ? "yes" : "no"
  };
}

function peTableTitle(sectionNumber, index, name) {
  return `Jadual ${sectionNumber.split(".")[0]}.${index + 1} : Pengiraan Penduduk Setara${text(name).trim() ? ` (${text(name).trim()})` : ""}`;
}

function normaliseRecord(value) {
  const defaults = createBlankRecord();
  const incoming = plainObject(value);
  const control = plainObject(incoming.control);
  const cover = plainObject(incoming.cover);
  const logos = plainObject(incoming.logos);
  const narrative = plainObject(incoming.narrative);
  const site = plainObject(incoming.site);
  const design = plainObject(incoming.design);
  const hydraulic = plainObject(incoming.hydraulic);
  const additionalPeTables = Array.isArray(incoming.additionalPeTables)
    ? incoming.additionalPeTables.map(normalisePeTable) : [];
  const normalisedCover = Object.fromEntries(
    Object.keys(defaults.cover).map((key) => [key, text(cover[key] ?? defaults.cover[key])])
  );
  normalisedCover.reportTitle = defaults.cover.reportTitle;
  if (normalisedCover.reportCode === "Rayuan") {
    normalisedCover.reportCode = "Rayuan Teknikal IWK";
  }
  if (!REPORT_CODE_OPTIONS.includes(normalisedCover.reportCode)) {
    normalisedCover.reportCode = defaults.cover.reportCode;
  }
  const normalisedControl = Object.fromEntries(
    Object.keys(defaults.control).map((key) => [key, text(control[key] ?? defaults.control[key])])
  );
  const formulaCandidates = [
    text(hydraulic.formulaId),
    ...(Array.isArray(hydraulic.formulaIds) ? hydraulic.formulaIds.map(text) : [])
  ];
  const validFormulaId = formulaCandidates.find((id) => Boolean(HYDRAULIC_FORMULAS[id])) || "";
  const normalisedSite = Object.fromEntries(
    Object.keys(defaults.site).map((key) => [key, text(site[key] ?? defaults.site[key])])
  );
  normalisedSite.existingSystemStatus = ["existing", "new"].includes(
    text(site.existingSystemStatus)
  )
    ? text(site.existingSystemStatus)
    : defaults.site.existingSystemStatus;
  normalisedSite.introductionType = ["new-school", "additional-block", "none"].includes(
    text(site.introductionType)
  )
    ? text(site.introductionType)
    : defaults.site.introductionType;

  return {
    figures: Object.fromEntries(["1.0", "5.0", "6.0", "6.1"].map((id) => [id,
      (Array.isArray(incoming.figures?.[id]) ? incoming.figures[id] : [])
        .map((figure) => {
          const item = plainObject(figure);
          return {
            image: /^data:image\/(png|jpeg);base64,[a-z0-9+/=\s]+$/i.test(text(item.image)) ? text(item.image) : "",
            width: Math.min(100, Math.max(20, numeric(item.width) ?? 100)),
            title: text(item.title),
            description: text(item.description)
          };
        })
    ])),
    control: normalisedControl,
    cover: normalisedCover,
    logos: Object.fromEntries(
      Object.keys(defaults.logos).map((key) => [key, text(logos[key] ?? defaults.logos[key])])
    ),
    narrative: Object.fromEntries(
      Object.keys(defaults.narrative).map((key) => [
        key,
        text(narrative[key] ?? defaults.narrative[key])
      ])
    ),
    site: normalisedSite,
    design: {
      peakFactorCoefficient: text(
        design.peakFactorCoefficient ?? defaults.design.peakFactorCoefficient
      )
    },
    criteria: normaliseRows(incoming.criteria, defaults.criteria, ["item", "value", "unit"]).filter(
      (criterion) => !/faktor aliran puncak/i.test(criterion.item) &&
        !FIXED_CRITERIA.some((fixed) => fixed.item.toLowerCase() === criterion.item.trim().toLowerCase())
    ),
    peBasis: text(incoming.peBasis),
    peTableName: text(incoming.peTableName),
    peTableDescription: text(incoming.peTableDescription),
    additionalPeTables,
    peRows: normalisePeRows(incoming.peRows, defaults.peRows),
    existingPeEnabled: text(incoming.existingPeEnabled) === "yes" ? "yes" : defaults.existingPeEnabled,
    existingPeRows: normalisePeRows(incoming.existingPeRows, defaults.existingPeRows),
    includeExistingPeInTotal:
      text(incoming.includeExistingPeInTotal) === "yes" ? "yes" : defaults.includeExistingPeInTotal,
    contentsSections: normaliseContentsSections(incoming.contentsSections),
    hydraulic: {
      calculationSource: ["excel", "mits"].includes(text(hydraulic.calculationSource))
        ? text(hydraulic.calculationSource)
        : "",
      formulaId: validFormulaId
    },
    appendices: normaliseRows(incoming.appendices, defaults.appendices, [
      "letter",
      "title",
      "reference"
    ])
  };
}

function setPath(record, path, value) {
  const [group, key] = path.split(".");
  if (!record[group] || !(key in record[group])) {
    return;
  }
  record[group][key] = text(value);
}

function getPath(record, path) {
  const [group, key] = path.split(".");
  return text(record[group]?.[key]);
}

function summarisePeTable(record) {
  const summariseRows = (rows) =>
    rows
      .map((row) => {
        const quantity = numeric(row.quantity);
        const rate = numeric(row.rate);
        const quantityDivisor = peQuantityDivisor(row.unit);
        const rawSubtotal =
          quantity !== null && rate !== null ? (quantity / quantityDivisor) * rate : null;
        const subtotal = rawSubtotal !== null ? Math.ceil(rawSubtotal) : null;
        return { ...row, quantityDivisor, rawSubtotal, subtotal };
      })
      .filter(
        (row) =>
          row.premises.trim() ||
          row.remarks.trim() ||
          row.quantity.trim() ||
          row.rate.trim() ||
          row.unit.trim() ||
          row.subtotal !== null
      );
  const rows = summariseRows(record.peRows);
  const existingPeEnabled = record.existingPeEnabled === "yes";
  const existingRows = existingPeEnabled ? summariseRows(record.existingPeRows) : [];
  const subtotal = rows.reduce((sum, row) => sum + (row.subtotal ?? 0), 0);
  const existingSubtotal = existingRows.reduce((sum, row) => sum + (row.subtotal ?? 0), 0);
  const includeExistingPeInTotal = existingPeEnabled && record.includeExistingPeInTotal === "yes";
  const includedExistingSubtotal = includeExistingPeInTotal ? existingSubtotal : 0;

  return {
    name: record.peTableName,
    description: record.peTableDescription,
    rows,
    existingPeEnabled,
    existingRows,
    subtotal,
    existingSubtotal,
    includeExistingPeInTotal,
    includedExistingSubtotal,
    total: subtotal + includedExistingSubtotal,
    hasCalculatedValue:
      rows.some((row) => row.subtotal !== null) ||
      (includeExistingPeInTotal && existingRows.some((row) => row.subtotal !== null))
  };
}

function summarisePe(value) {
  const record = normaliseRecord(value);
  const tables = [record, ...record.additionalPeTables].map(summarisePeTable);
  return {
    ...tables[0],
    tables
  };
}

function calculatePreliminaryDesign(value, tableIndex = 0) {
  const record = normaliseRecord(value);
  const tables = summarisePe(record).tables;
  const pe = tables[tableIndex] || tables[0];
  const coefficient = numeric(record.design.peakFactorCoefficient);
  const exponent = -0.11;
  const flowRateM3PerPeDay = 0.15;

  if (!pe.hasCalculatedValue || pe.total <= 0 || coefficient === null) {
    return {
      pe: pe.total,
      coefficient,
      exponent,
      flowRateM3PerPeDay,
      populationThousands: null,
      adwfLps: null,
      peakFlowFactor: null,
      designPeakFlowLps: null
    };
  }

  const populationThousands = pe.total / 1000;
  const adwfLps = (pe.total * flowRateM3PerPeDay * 1000) / (24 * 60 * 60);
  const peakFlowFactor = coefficient * Math.pow(populationThousands, exponent);

  return {
    pe: pe.total,
    coefficient,
    exponent,
    flowRateM3PerPeDay,
    populationThousands,
    adwfLps,
    peakFlowFactor,
    designPeakFlowLps: adwfLps * peakFlowFactor
  };
}

function activeRows(rows, keys) {
  return rows.filter((row) => keys.some((key) => text(row[key]).trim()));
}

function requiredFieldsMissing(value) {
  const record = normaliseRecord(value);
  const included = (id) =>
    record.contentsSections.some((section) => section.id === id && section.enabled === "yes");
  const required = [
    ["control.reportDate", "Tarikh laporan"],
    ["cover.projectTitle", "Tajuk projek"],
    ["cover.client", "Tetuan / pelanggan"]
  ];
  if (included("2.0")) {
    required.push(["narrative.objective", "Objektif"]);
  }
  if (included("6.0")) {
    required.push(["narrative.proposal", "Cadangan sistem rawatan"]);
    if (isAppealSubmission(record.cover.reportCode)) {
      required.push(["narrative.appeal", "Rayuan"]);
    }
  }

  const missing = required
    .filter(([path]) => !getPath(record, path).trim())
    .map(([, label]) => label);
  if (included("8.0")) {
    if (!record.hydraulic.calculationSource) {
      missing.push("Output pengiraan hidraulik");
    }
    if (!record.hydraulic.formulaId) {
      missing.push("Formula hidraulik");
    }
  }
  if (
    included("5.0") &&
    record.site.existingSystemStatus === "existing" &&
    !record.narrative.existingSystem.trim()
  ) {
    missing.push("Sejarah tapak dan sistem sedia ada");
  }
  return missing;
}

globalThis.SwaReportModel = Object.freeze({
  APP_META,
  FIXED_CRITERIA,
  HYDRAULIC_FORMULAS,
  PE_PREMISES_OPTIONS,
  REPORT_CODE_OPTIONS,
  REPORT_SECTIONS,
  activeRows,
  calculatePreliminaryDesign,
  createBlankRecord,
  createPeTable,
  peTableTitle,
  figureLabel,
  isAppealSubmission,
  proposalSectionTitle,
  getPath,
  normaliseRecord,
  requiredFieldsMissing,
  safeFileStem,
  setPath,
  summarisePe
});
})();
