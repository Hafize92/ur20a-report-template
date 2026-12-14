const {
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
} = globalThis.SwaReportModel;

const editor = document.querySelector("#recordEditor");
const reportDocument = document.querySelector("#reportDocument");
const saveState = document.querySelector("#saveState");
const formulaChoice = document.querySelector("#hydraulicFormulaChoice");
const formulaSelection = document.querySelector("#selectedHydraulicFormulas");
const projectCopyName = document.querySelector("#projectCopyName");
const savedProjectCopies = document.querySelector("#savedProjectCopies");
const activeProjectCopy = document.querySelector("#activeProjectCopy");
const contentsSectionsEditor = document.querySelector("#contentsSectionsEditor");
const siteIntroductionFields = document.querySelector("#siteIntroductionFields");
const existingSchoolIntroField = document.querySelector("#existingSchoolIntroField");
const passwordGate = document.querySelector("#passwordGate");
const passwordForm = document.querySelector("#passwordForm");
const passwordInput = document.querySelector("#appPassword");
const passwordError = document.querySelector("#passwordError");
const peTableTemplate = document.querySelector("#primaryPeTable").cloneNode(true);

const APP_PASSWORD = "pendksi1";

const HYDRAULIC_SOURCE_LABELS = Object.freeze({
  excel: "Excel sheet formula",
  mits: "Computer software (MiTS)"
});

const HARDCODED_LOGOS = Object.freeze({
  projectOwner: "./assets/pemilik.png",
  projectManager: "./assets/jkr.png",
  designTeam: "./assets/jkr.png"
});

const REGISTRATION_PREFIX = "No. Pendaftaran LJM :";

const STANDARD_CRITERIA_BASIS =
  "Reka bentuk sistem pembetungan adalah berdasarkan kepada garis panduan Code of Practice for Design and Installation of Sewerage System: MS 1228: 1991 dan Malaysian Sewerage Industry Guidelines (MSIG) terbitan Suruhanjaya Perkhidmatan Air Negara (SPAN).";

const STANDARD_PE_BASIS =
  "Kiraan Penduduk Setara (PE) menggunakan Table 3-1: PE for Various Premises/Establishments MSIG Volume 1 Planning Principle & Tools 1st Edition Januari 2025";

const HISTORY_FIELDS = Object.freeze([
  "cover.client",
  "cover.certifierName",
  "cover.certifierRegistration",
  "cover.certifierRole",
  "cover.projectOwner",
  "cover.projectManager",
  "cover.designTeam"
]);

const CARD_DEFINITIONS = Object.freeze({
  criteria: Object.freeze({
    bodyId: "criteriaEditor",
    fields: Object.freeze([
      { key: "item", label: "Kriteria" },
      { key: "value", label: "Value" },
      { key: "unit", label: "Unit / note" }
    ]),
    blank: Object.freeze({ item: "", value: "", unit: "" })
  }),
  appendices: Object.freeze({
    bodyId: "appendixEditor",
    fields: Object.freeze([
      { key: "letter", label: "Appendix letter" },
      { key: "title", label: "Appendix title" },
      { key: "reference", label: "Reference / note" }
    ]),
    blank: Object.freeze({ letter: "", title: "", reference: "" })
  })
});

const PE_BLANK_ROW = Object.freeze({
  remarks: "",
  premisesId: "",
  premises: "",
  quantity: "",
  rate: "",
  unit: ""
});

let record = loadRecord();
let entryHistory = loadHistory();
let projectLibrary = loadProjectLibrary();
let activeProjectId = loadActiveProjectId();
let resizeRenderTimer = 0;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isAppUnlocked() {
  try {
    return sessionStorage.getItem(APP_META.authKey) === "unlocked";
  } catch {
    return false;
  }
}

function unlockApp() {
  document.body.classList.remove("auth-locked");
  if (passwordInput) {
    passwordInput.value = "";
  }
  if (passwordError) {
    passwordError.textContent = "";
  }
}

function installPasswordGate() {
  if (!passwordForm) {
    document.body.classList.remove("auth-locked");
    return;
  }
  if (isAppUnlocked()) {
    unlockApp();
  }
  passwordForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if ((passwordInput?.value || "") === APP_PASSWORD) {
      try {
        sessionStorage.setItem(APP_META.authKey, "unlocked");
      } catch {
        // Continue without persistence when storage is unavailable.
      }
      unlockApp();
      return;
    }
    if (passwordError) {
      passwordError.textContent = "Password tidak tepat.";
    }
    passwordInput?.focus();
    passwordInput?.select();
  });
}

function loadRecord() {
  try {
    return normaliseRecord(JSON.parse(localStorage.getItem(APP_META.storageKey)));
  } catch {
    return createBlankRecord();
  }
}

function loadHistory() {
  try {
    const loaded = JSON.parse(localStorage.getItem(APP_META.historyKey)) || {};
    return Object.fromEntries(
      HISTORY_FIELDS.map((path) => [
        path,
        Array.isArray(loaded[path])
          ? loaded[path].filter((value) => typeof value === "string" && value.trim()).slice(0, 12)
          : []
      ])
    );
  } catch {
    return Object.fromEntries(HISTORY_FIELDS.map((path) => [path, []]));
  }
}

function loadProjectLibrary() {
  try {
    const loaded = JSON.parse(localStorage.getItem(APP_META.projectLibraryKey));
    if (!Array.isArray(loaded)) {
      return [];
    }
    return loaded
      .filter((item) => item && typeof item.id === "string" && typeof item.name === "string")
      .map((item) => ({
        id: item.id,
        name: item.name,
        record: normaliseRecord(item.record),
        updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : ""
      }));
  } catch {
    return [];
  }
}

function loadActiveProjectId() {
  const activeId = localStorage.getItem(APP_META.activeProjectKey) || "";
  return projectLibrary.some((project) => project.id === activeId) ? activeId : "";
}

function setActiveProjectId(id) {
  activeProjectId = id;
  if (id) {
    localStorage.setItem(APP_META.activeProjectKey, id);
  } else {
    localStorage.removeItem(APP_META.activeProjectKey);
  }
}

function saveProjectLibrary() {
  try {
    localStorage.setItem(APP_META.projectLibraryKey, JSON.stringify(projectLibrary));
    return true;
  } catch {
    noteSaved("Unable to save project copy: reduce image sizes or export the record for backup");
    return false;
  }
}

function activeProject() {
  return projectLibrary.find((project) => project.id === activeProjectId);
}

function stripReportCodeSuffix(value) {
  return REPORT_CODE_OPTIONS.reduce((base, code) => {
    const suffix = ` - ${code}`;
    return base.toLowerCase().endsWith(suffix.toLowerCase())
      ? base.slice(0, -suffix.length).trim()
      : base;
  }, value.trim());
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripExportNameSuffix(value) {
  return REPORT_CODE_OPTIONS.reduce((base, code) => {
    const suffixPattern = new RegExp(`\\s+-\\s+\\d{6}\\s+-\\s+${escapeRegExp(code)}$`, "i");
    return base.match(suffixPattern) ? base.replace(suffixPattern, "").trim() : base;
  }, stripReportCodeSuffix(value));
}

function projectCopyNameWithReportCode(value) {
  const base = stripReportCodeSuffix(value || "");
  const reportCode = record.cover.reportCode.trim();
  return base && reportCode ? `${base} - ${reportCode}` : base;
}

function compactDateStamp(date = new Date()) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear()).slice(-2);
  return `${day}${month}${year}`;
}

function projectCopyFileStem() {
  const project = activeProject();
  const base = stripExportNameSuffix(
    projectCopyName.value.trim() ||
      (project ? project.name : "") ||
      record.cover.projectTitle.trim() ||
      "record"
  );
  const reportCode = record.cover.reportCode.trim();
  return safeFileStem([base, compactDateStamp(), reportCode].filter(Boolean).join(" - "));
}

function renderProjectLibrary() {
  const selected = savedProjectCopies.value || activeProjectId;
  savedProjectCopies.replaceChildren(new Option("Select a saved project", ""));
  projectLibrary.forEach((project) => {
    savedProjectCopies.append(new Option(project.name, project.id));
  });
  savedProjectCopies.value = projectLibrary.some((project) => project.id === selected)
    ? selected
    : "";
  const project = activeProject();
  activeProjectCopy.textContent = project
    ? `Active copy: ${project.name} (changes autosave into this copy)`
    : "Active copy: unsaved working draft";
}

function installDetailsFooterControls() {
  editor.querySelectorAll("details").forEach((details) => {
    if (details.querySelector("[data-close-details]")) {
      return;
    }
    const actions = node("div", "details-bottom-actions");
    const close = node("button", "details-close-button", "▲ Close this section");
    close.type = "button";
    close.dataset.closeDetails = "true";
    actions.append(close);
    details.append(actions);
  });
}

function updateActiveProject() {
  const project = activeProject();
  if (!project) {
    return true;
  }
  project.record = clone(record);
  project.updatedAt = new Date().toISOString();
  return saveProjectLibrary();
}

function node(tag, className, text) {
  const output = document.createElement(tag);
  if (className) {
    output.className = className;
  }
  if (text !== undefined) {
    output.textContent = text;
  }
  return output;
}

function filled(value) {
  return typeof value === "string" && value.trim() !== "";
}

function displayValue(tag, value, placeholder, className = "") {
  const output = node(tag, className);
  if (filled(value)) {
    output.textContent = value;
  } else {
    output.textContent = `[${placeholder}]`;
    output.classList.add("pending-value");
  }
  return output;
}

function certifierRegistrationText() {
  const registration = record.cover.certifierRegistration.trim();
  if (!registration) {
    return "";
  }
  return /^No\.?\s*Pendaftaran\s+LJM\s*:/i.test(registration)
    ? registration
    : `${REGISTRATION_PREFIX} ${registration}`;
}

function installFormatToolbars() {
  document.querySelectorAll('textarea[data-field^="narrative."], textarea[data-content-section][data-key="content"]').forEach((input) => {
    if (input.previousElementSibling?.classList.contains("text-format-toolbar")) return;
    const toolbar = node("div", "text-format-toolbar");
    toolbar.setAttribute("role", "group");
    toolbar.setAttribute("aria-label", "Format teks terpilih");
    [["b", "B", "Bold"], ["i", "I", "Italic"], ["u", "U", "Garis bawah"]].forEach(([tag, label, title]) => {
      const button = node("button", "", label);
      button.type = "button";
      button.title = title;
      button.setAttribute("aria-label", title);
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => {
        if (input.disabled) return;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        if (start === end) { input.focus(); return; }
        const selected = input.value.slice(start, end);
        const replacement = selected.split(/(\n\s*\n)/).map((part, index) =>
          index % 2 || !part ? part : `[${tag}]${part}[/${tag}]`
        ).join("");
        input.setRangeText(replacement, start, end, "select");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      });
      toolbar.append(button);
    });
    toolbar.append(node("small", "", "Pilih teks, kemudian B / I / U. Penanda format dipaparkan dalam editor sahaja."));
    input.before(toolbar);
  });
}

new MutationObserver(installFormatToolbars).observe(document.body, { childList: true, subtree: true });
installFormatToolbars();

function formattedText(tag, value) {
  const element = node(tag);
  const stack = [element];
  const tags = { b: "strong", i: "em", u: "u" };
  value.split(/(\[\/?[biu]\])/g).forEach((part) => {
    const open = part.match(/^\[([biu])\]$/);
    const close = part.match(/^\[\/([biu])\]$/);
    if (open) {
      const span = node(tags[open[1]]);
      stack.at(-1).append(span);
      stack.push(span);
    } else if (close && stack.length > 1 && stack.at(-1).tagName.toLowerCase() === tags[close[1]]) {
      stack.pop();
    } else {
      stack.at(-1).append(document.createTextNode(part));
    }
  });
  return element;
}

function paragraphValue(parent, value, placeholder) {
  if (!filled(value)) {
    parent.append(displayValue("p", value, placeholder));
    return;
  }
  const lines = value.split(/\r?\n/);
  const hasRomanList = lines.some((line) => /^\s*[ivxlcdm]+[.)]\s+/i.test(line));
  if (!hasRomanList) {
    const paragraph = formattedText("p", value);
    paragraph.dataset.formattedSource = value;
    parent.append(paragraph);
    return;
  }

  let list = null;
  lines.forEach((line) => {
    const listItem = line.match(/^\s*[ivxlcdm]+[.)]\s+(.+)$/i);
    if (listItem) {
      if (!list) {
        list = node("ol", "report-subtext-list");
        parent.append(list);
      }
      list.append(formattedText("li", listItem[1]));
      return;
    }
    list = null;
    if (line.trim()) {
      parent.append(formattedText("p", line.trim()));
    }
  });
}

function formatAmount(value, maximumDigits = 2) {
  return Number(value).toLocaleString("en-MY", {
    minimumFractionDigits: Number.isInteger(Number(value)) ? 0 : Math.min(1, maximumDigits),
    maximumFractionDigits: maximumDigits
  });
}

function inputForRow(arrayName, index, field, tableRecord = record) {
  const label = node("label");
  label.append(field.label);
  const input = document.createElement("input");
  input.dataset.array = arrayName;
  input.dataset.index = String(index);
  input.dataset.key = field.key;
  input.type = field.type || "text";
  if (field.type === "number") {
    input.step = "any";
  }
  input.value = tableRecord[arrayName][index][field.key] || "";
  label.append(input);
  return label;
}

function syncContentSectionNumbers() {
  let runningNumber = 1;
  record.contentsSections.forEach((section) => {
    section.number = section.enabled === "yes" ? `${runningNumber++}.0` : "";
    if (section.id === "6.0") {
      section.title = proposalSectionTitle(record.cover.reportCode);
    }
  });
  syncEditorSections();
  syncPeTableCaptions();
}

function syncEditorSections() {
  editor.querySelectorAll("[data-editor-section]").forEach((details) => {
    const section = record.contentsSections.find((item) => item.id === details.dataset.editorSection);
    const summary = details.querySelector("summary");
    if (!details.dataset.baseTitle) {
      details.dataset.baseTitle = summary.textContent.replace(/^\d+\.0\s+/, "");
    }
    details.hidden = !section || section.enabled !== "yes";
    if (details.hidden) details.open = false;
    const title = section?.id === "6.0" && isAppealSubmission(record.cover.reportCode)
      ? "Rayuan dan Cadangan sistem rawatan kumbahan projek"
      : details.dataset.baseTitle;
    summary.textContent = `${section?.number || ""} ${title}`.trim();
  });
  syncAppealFields();
}

function activeContentsSections() {
  syncContentSectionNumbers();
  return record.contentsSections.filter((section) => section.enabled === "yes");
}

function removeButton(arrayName, index) {
  const remove = node("button", "row-remove", "Remove");
  remove.type = "button";
  remove.dataset.remove = arrayName;
  remove.dataset.index = String(index);
  return remove;
}

function renderCardEditors() {
  Object.entries(CARD_DEFINITIONS).forEach(([arrayName, definition]) => {
    const body = document.querySelector(`#${definition.bodyId}`);
    body.replaceChildren();
    record[arrayName].forEach((rowData, index) => {
      const card = node("section", "repeat-card");
      const grid = node("div", `repeat-grid ${arrayName}-grid`);
      definition.fields.forEach((field) => grid.append(inputForRow(arrayName, index, field)));
      card.append(grid, removeButton(arrayName, index));
      body.append(card);
    });
  });
}

function contentSectionField(index, key, label, tag = "input") {
  const wrapper = node("label");
  wrapper.append(label);
  const input = document.createElement(tag);
  input.dataset.contentSection = String(index);
  input.dataset.key = key;
  if (tag === "textarea") {
    input.rows = 3;
  }
  input.value = record.contentsSections[index][key] || "";
  wrapper.append(input);
  return wrapper;
}

function contentSectionNumberField(index) {
  const wrapper = node("label");
  wrapper.append("Section no. (auto)");
  const input = document.createElement("input");
  input.className = "auto-section-number";
  input.readOnly = true;
  input.tabIndex = -1;
  input.value = record.contentsSections[index].number || "Excluded";
  wrapper.append(input);
  return wrapper;
}

function renderContentsSectionsEditor() {
  syncContentSectionNumbers();
  contentsSectionsEditor.replaceChildren();
  record.contentsSections.forEach((sectionData, index) => {
    const card = node("section", "repeat-card contents-section-card");
    const grid = node("div", "repeat-grid contents-section-grid");
    const include = node("label");
    include.append("Include in report");
    const select = document.createElement("select");
    select.dataset.contentSection = String(index);
    select.dataset.key = "enabled";
    select.append(new Option("Include", "yes"), new Option("Exclude", "no"));
    select.value = sectionData.enabled;
    include.append(select);
    grid.append(
      include,
      contentSectionNumberField(index),
      contentSectionField(index, "title", "Section title")
    );
    card.append(grid);
    if (!REPORT_SECTIONS.some(([number]) => number === sectionData.id)) {
      card.append(
        contentSectionField(
          index,
          "content",
          "Additional section text (supports lines beginning i. and ii.)",
          "textarea"
        )
      );
    }
    if (!REPORT_SECTIONS.some(([number]) => number === sectionData.id)) {
      const remove = node("button", "row-remove", "Remove section");
      remove.type = "button";
      remove.dataset.removeContentSection = String(index);
      card.append(remove);
    }
    contentsSectionsEditor.append(card);
  });
}

function renderPeTableEditor(body, arrayName, tableRecord) {
  body.replaceChildren();
  tableRecord[arrayName].forEach((rowData, index) => {
    const row = node("tr");
    const premisesCell = node("td");
    const premises = document.createElement("select");
    premises.dataset.array = arrayName;
    premises.dataset.index = String(index);
    premises.dataset.key = "premisesId";
    premises.append(new Option("Select MSIG premise", ""));
    PE_PREMISES_OPTIONS.forEach((option) => {
      premises.append(new Option(option.premises, option.id));
    });
    premises.value = rowData.premisesId || "";
    premisesCell.append(premises);
    const remarks = inputForRow(arrayName, index, {
      key: "remarks",
      label: "Remarks"
    }, tableRecord);
    remarks.querySelector("input").placeholder = "e.g. Bilik Darjah";
    premisesCell.append(remarks);
    row.append(premisesCell);

    const quantityCell = node("td");
    const quantity = document.createElement("input");
    quantity.dataset.array = arrayName;
    quantity.dataset.index = String(index);
    quantity.dataset.key = "quantity";
    quantity.type = "number";
    quantity.step = "any";
    quantity.value = rowData.quantity || "";
    quantityCell.append(quantity);
    row.append(quantityCell);

    const actionCell = node("td");
    actionCell.append(removeButton(arrayName, index));
    row.append(actionCell);
    body.append(row);
  });
}

function peRecordForElement(element) {
  const index = Number(element.closest("[data-pe-table]")?.dataset.peTable || 0);
  return index === 0 ? record : record.additionalPeTables[index - 1];
}

function syncPeTableCaptions() {
  const sectionNumber = record.contentsSections.find((section) => section.id === "4.0")?.number || "4.0";
  const tables = [record, ...record.additionalPeTables];
  editor.querySelectorAll("[data-pe-table]").forEach((container) => {
    const index = Number(container.dataset.peTable);
    if (tables[index]) {
      container.querySelector("[data-pe-caption]").textContent = peTableTitle(sectionNumber, index, tables[index].peTableName);
    }
  });
}

function renderPeEditor() {
  const additional = document.querySelector("#additionalPeTables");
  additional.replaceChildren();
  record.additionalPeTables.forEach((table, index) => {
    const container = peTableTemplate.cloneNode(true);
    container.removeAttribute("id");
    container.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    container.dataset.peTable = String(index + 1);
    const remove = node("button", "row-remove", "Buang jadual PE");
    remove.type = "button";
    remove.dataset.removePeTable = String(index + 1);
    container.append(remove);
    additional.append(container);
  });
  editor.querySelectorAll("[data-pe-table]").forEach((container) => {
    const tableRecord = peRecordForElement(container);
    container.querySelectorAll("[data-simple-field]").forEach((input) => {
      input.value = tableRecord[input.dataset.simpleField] || "";
    });
    container.querySelectorAll("[data-pe-array]").forEach((body) => {
      renderPeTableEditor(body, body.dataset.peArray, tableRecord);
    });
    const existingFields = container.querySelector("[data-existing-pe-fields]");
    existingFields.hidden = tableRecord.existingPeEnabled !== "yes";
  });
  syncPeTableCaptions();
}

function storeHistoryEntry(path, value) {
  if (!HISTORY_FIELDS.includes(path) || !filled(value)) {
    return;
  }
  entryHistory[path] = [value.trim(), ...entryHistory[path].filter((item) => item !== value.trim())].slice(
    0,
    12
  );
  localStorage.setItem(APP_META.historyKey, JSON.stringify(entryHistory));
  renderHistoryChoices();
}

function renderHistoryChoices() {
  const datalistIds = {
    "cover.client": "history-client",
    "cover.certifierName": "history-certifierName",
    "cover.certifierRegistration": "history-certifierRegistration"
  };
  Object.entries(datalistIds).forEach(([path, id]) => {
    const list = document.querySelector(`#${id}`);
    list.replaceChildren();
    entryHistory[path].forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      list.append(option);
    });
  });

  editor.querySelectorAll("[data-history-pick]").forEach((picker) => {
    const current = picker.value;
    picker.replaceChildren(new Option("Select a saved entry", ""));
    entryHistory[picker.dataset.historyPick].forEach((value) => {
      picker.append(new Option(value.replace(/\s+/g, " ").slice(0, 90), value));
    });
    picker.value = current;
  });
}

function renderSelectedFormulas() {
  formulaSelection.replaceChildren();
  if (!record.hydraulic.formulaId) {
    formulaSelection.append(node("p", "field-note", "No hydraulic formula has been selected."));
    return;
  }
  const formula = HYDRAULIC_FORMULAS[record.hydraulic.formulaId];
  const item = node("div", "selected-method");
  item.append(node("strong", "", formula.label), node("span", "", formula.equation));
  const remove = node("button", "row-remove", "Remove");
  remove.type = "button";
  remove.dataset.removeFormula = formula.id;
  item.append(remove);
  formulaSelection.append(item);
}

function syncSiteFields() {
  const existingSystemField = document.querySelector("#existingSystemNarrativeField");
  existingSystemField.hidden = record.site.existingSystemStatus === "new";
  existingSystemField.querySelector("textarea").disabled =
    record.site.existingSystemStatus === "new";

  const includeSiteSentence = record.site.introductionType !== "none";
  siteIntroductionFields.hidden = !includeSiteSentence;
  siteIntroductionFields.querySelectorAll("input").forEach((input) => {
    input.disabled = !includeSiteSentence;
  });
  existingSchoolIntroField.hidden = record.site.introductionType !== "additional-block";
  existingSchoolIntroField.querySelector("input").disabled =
    !includeSiteSentence || record.site.introductionType !== "additional-block";
}

function syncAppealFields() {
  const appeal = isAppealSubmission(record.cover.reportCode);
  const section = record.contentsSections.find((item) => item.id === "6.0");
  const prefix = (section?.number || "6.0").split(".")[0];
  const field = document.querySelector("#appealNarrativeField");
  field.querySelector("span").textContent = `${prefix}.1 Rayuan`;
  field.hidden = !appeal;
  field.querySelector("textarea").disabled = !appeal;
  editor.querySelector('[data-figure-editor="6.1"]').hidden = !appeal;
  document.querySelector("#proposalFieldLabel").textContent = appeal
    ? `${prefix}.2 Cadangan sistem rawatan`
    : "Cadangan sistem rawatan";
}

function populateFields() {
  syncAppealFields();
  renderFigureEditors();
  editor.querySelectorAll("[data-field]").forEach((input) => {
    input.value = getPath(record, input.dataset.field);
  });
  editor.querySelectorAll("[data-simple-field]").forEach((input) => {
    input.value = record[input.dataset.simpleField] || "";
  });
  editor.querySelectorAll("[data-hydraulic-field]").forEach((input) => {
    input.value = record.hydraulic[input.dataset.hydraulicField] || "";
  });
  editor.querySelectorAll("[data-site-field]").forEach((input) => {
    input.value = record.site[input.dataset.siteField] || "";
  });
  editor.querySelectorAll("[data-design-field]").forEach((input) => {
    input.value = record.design[input.dataset.designField] || "";
  });
  syncSiteFields();
  formulaChoice.value = record.hydraulic.formulaId || "";
  renderHistoryChoices();
  renderCardEditors();
  renderContentsSectionsEditor();
  renderPeEditor();
  renderSelectedFormulas();
  renderProjectLibrary();
}

function noteSaved(message = "Saved in this browser profile") {
  saveState.textContent = `${message} - ${new Date().toLocaleTimeString("en-MY", {
    hour: "2-digit",
    minute: "2-digit"
  })}`;
}

function saveAndRender(message) {
  syncContentSectionNumbers();
  try {
    localStorage.setItem(APP_META.storageKey, JSON.stringify(record));
    if (updateActiveProject()) noteSaved(message);
  } catch {
    noteSaved("Unable to save: reduce image sizes or export the record for backup");
  }
  renderReport();
}

function reportTable(headers, className = "") {
  const table = node("table", `report-table ${className}`.trim());
  const head = node("thead");
  const row = node("tr");
  headers.forEach((heading) => row.append(node("th", "", heading)));
  head.append(row);
  const body = node("tbody");
  table.append(head, body);
  return { table, body };
}

function reportCell(row, value, placeholder = "") {
  const cell = node("td");
  if (filled(value)) {
    cell.textContent = value;
  } else if (placeholder) {
    cell.textContent = `[${placeholder}]`;
    cell.className = "pending-cell";
  }
  row.append(cell);
  return cell;
}

function createReportSection(number, title) {
  const section = node("section", "report-section");
  section.append(node("h2", "", `${number} ${title}`));
  return section;
}

function createConfiguredSection(config, number, title) {
  const section = createReportSection(config?.number || number, config?.title || title);
  section.dataset.reportSectionId = config?.id || number;
  return section;
}

function logoForParty(key, label) {
  const image = document.createElement("img");
  image.className = "party-logo";
  image.alt = `Logo ${label}`;
  image.src = HARDCODED_LOGOS[key];
  return image;
}

function renderCover() {
  const page = node("section", "print-page cover-page");
  page.append(displayValue("h2", record.cover.projectTitle, "Tajuk projek", "project-title"));
  const client = node("p", "client-line");
  client.append("UNTUK TETUAN: ", displayValue("span", record.cover.client, "Nama tetuan"));
  page.append(client);

  const reportTitle = node("div", "report-title-block");
  reportTitle.append(
    displayValue("div", record.cover.reportTitle, "Tajuk laporan"),
    displayValue("div", record.cover.reportCode, "Kod laporan")
  );
  if (filled(record.control.documentReference)) {
    reportTitle.append(
      node(
        "div",
        "cover-document-reference",
        `RUJUKAN IWK: ${record.control.documentReference}`
      )
    );
  }
  if (filled(record.control.submissionNumber)) {
    reportTitle.append(node("div", "cover-submission", `SUBMISSION KE-${record.control.submissionNumber}`));
  }
  page.append(reportTitle);

  const stakeholders = node("div", "stakeholders");
  [
    ["projectOwner", "PEMILIK PROJEK", record.cover.projectOwner],
    ["projectManager", "PENGURUS PROJEK", record.cover.projectManager],
    ["designTeam", "PASUKAN REKABENTUK", record.cover.designTeam]
  ].forEach(([key, label, value]) => {
    const block = node("section");
    block.append(node("h3", "", `${label}:`), logoForParty(key, label), displayValue("p", value, "Nama dan alamat"));
    stakeholders.append(block);
  });
  page.append(stakeholders);

  const certification = node("div", "certification");
  certification.append(
    displayValue(
      "p",
      record.cover.certificationStatement,
      "Pernyataan pengesahan jurutera"
    ),
    node("div", "signature-line")
  );
  const certifier = node("div", "certifier");
  certifier.append(
    displayValue("strong", record.cover.certifierName, "Nama jurutera pengesah"),
    displayValue("div", certifierRegistrationText(), `${REGISTRATION_PREFIX} [nombor]`),
    displayValue("div", record.cover.certifierRole, "Jawatan / pejabat")
  );
  certification.append(certifier);
  page.append(certification);

  const coverControl = node("div", "cover-control");
  coverControl.append(displayValue("p", record.control.reportDate, "Tarikh laporan", "cover-date"));
  page.append(coverControl);
  return page;
}

function renderContents() {
  const page = node("section", "print-page contents-page");
  page.append(node("h2", "", "ISI KANDUNGAN"));
  const heading = node("div", "contents-list-heading");
  heading.append(
    node("span", "", "NO."),
    node("span", "", "KANDUNGAN"),
    node("span", "", "M/S")
  );
  const list = node("ol", "contents-list");
  activeContentsSections().forEach(({ id, number, title }) => {
    const item = node("li", "contents-item");
    item.dataset.contentsTarget = id;
    item.append(
      node("span", "contents-section-number", number),
      node("span", "contents-section-title", title),
      node("span", "contents-page-number", "-")
    );
    list.append(item);
    if (id === "6.0" && isAppealSubmission(record.cover.reportCode)) {
      ["Rayuan", "Cadangan sistem rawatan"].forEach((title, index) => {
        const subitem = node("li", "contents-item contents-subitem");
        subitem.dataset.contentsTarget = `6.0-${index + 1}`;
        subitem.append(
          node("span", "contents-section-number", `${number.split(".")[0]}.${index + 1}`),
          node("span", "contents-section-title", title),
          node("span", "contents-page-number", "-")
        );
        list.append(subitem);
      });
    }
  });
  page.append(heading);
  page.append(list);
  return page;
}

function renderCriteria(body, config) {
  const section = createConfiguredSection(config, "3.0", "KRITERIA REKABENTUK");
  section.append(node("p", "", STANDARD_CRITERIA_BASIS));
  [...FIXED_CRITERIA, ...activeRows(record.criteria, ["item", "value", "unit"])]
    .filter((criterion) => !/faktor aliran puncak/i.test(criterion.item))
    .forEach((criterion) => {
    const sentence = node("p", "criterion-sentence");
    sentence.append(
      `${criterion.item || "[Kriteria]"} yang digunakan dalam reka bentuk ini ialah `,
      displayValue("span", criterion.value, "nilai")
    );
    if (filled(criterion.unit)) {
      sentence.append(` ${criterion.unit}`);
    }
    sentence.append(".");
    section.append(sentence);
  });
  const peakFlow = node("p", "criterion-sentence formula-inline");
  peakFlow.append(
    "Faktor aliran puncak (peak flow) yang digunakan ialah ",
    displayValue("span", record.design.peakFactorCoefficient, "3.4"),
    " x P"
  );
  peakFlow.append(node("sup", "", "-0.11"), ", dengan P ialah PE dalam unit ribu.");
  section.append(peakFlow);
  body.append(section);
}

function peRateLabel(entry) {
  const rate = String(entry.rate || "").trim();
  const unit = String(entry.unit || "").trim();
  if (!rate && !unit) {
    return "";
  }
  return unit ? `${rate || "[PE]"}/${unit}` : rate;
}

function appendPeRows(table, rows, blankText, subtotalLabel, subtotalValue) {
  if (!rows.length) {
    const blank = node("tr");
    const cell = node("td", "pending-cell", blankText);
    cell.colSpan = 4;
    blank.append(cell);
    table.body.append(blank);
  } else {
    rows.forEach((entry) => {
      const row = node("tr");
      const premisesCell = reportCell(row, entry.premises, "Premis");
      if (filled(entry.remarks)) {
        premisesCell.append(node("span", "pe-remarks", entry.remarks));
      }
      reportCell(row, entry.quantity);
      reportCell(row, peRateLabel(entry));
      reportCell(row, entry.subtotal === null ? "" : formatAmount(entry.subtotal), "PE");
      table.body.append(row);
    });
  }
  const subtotal = node("tr", "pe-subtotal");
  const label = node("td", "", subtotalLabel);
  label.colSpan = 3;
  subtotal.append(label);
  reportCell(subtotal, rows.length ? formatAmount(subtotalValue) : "", "PE");
  table.body.append(subtotal);
}

function renderPe(body, config) {
  const summary = summarisePe(record);
  summary.tables.forEach((table, index) => renderPeGroup(body, config, table, index));
}

function renderPeGroup(body, config, summary, index) {
  const section = index === 0
    ? createConfiguredSection(config, "4.0", "PENGIRAAN PENDUDUK SETARA (PE)")
    : node("section", "report-section");
  if (index === 0) section.append(node("p", "", STANDARD_PE_BASIS));
  section.append(node("h3", "pe-table-caption", peTableTitle(config.number || "4.0", index, summary.name)));
  section.append(node("p", "pe-table-title", "PE Cadangan Projek"));
  const proposedTable = reportTable([
    "Jenis Premis",
    "Kuantiti / Keluasan",
    "PE / Unit",
    "Sub Jumlah PE"
  ]);
  appendPeRows(
    proposedTable,
    summary.rows,
    "[Masukkan baris pengiraan PE cadangan]",
    "JUMLAH PE CADANGAN",
    summary.subtotal
  );
  section.append(proposedTable.table);

  if (summary.existingPeEnabled) {
    section.append(node("p", "pe-table-title", "PE Sedia Ada"));
    const existingTable = reportTable([
      "Jenis Premis",
      "Kuantiti / Keluasan",
      "PE / Unit",
      "Sub Jumlah PE"
    ]);
    appendPeRows(
      existingTable,
      summary.existingRows,
      "[Masukkan baris PE sedia ada, jika berkaitan]",
      "JUMLAH PE SEDIA ADA",
      summary.existingSubtotal
    );
    section.append(existingTable.table);

    section.append(
      node(
        "p",
        "pe-total-note",
        summary.includeExistingPeInTotal
          ? "PE sedia ada diambil kira dalam jumlah PE keseluruhan untuk pengiraan rekabentuk awalan."
          : "PE sedia ada direkodkan sebagai rujukan dan tidak diambil kira dalam jumlah PE keseluruhan."
      )
    );
  }

  const summaryTable = reportTable(["Perkara", "PE"], "pe-summary-table");
  const proposedSummary = node("tr");
  reportCell(proposedSummary, "Jumlah PE cadangan");
  reportCell(proposedSummary, summary.rows.length ? formatAmount(summary.subtotal) : "", "PE");
  summaryTable.body.append(proposedSummary);
  if (summary.existingPeEnabled) {
    const existingSummary = node("tr");
    reportCell(
      existingSummary,
      summary.includeExistingPeInTotal
        ? "Jumlah PE sedia ada yang diambil kira"
        : "Jumlah PE sedia ada yang tidak dijumlahkan"
    );
    reportCell(
      existingSummary,
      summary.existingRows.length ? formatAmount(summary.existingSubtotal) : "",
      "PE"
    );
    summaryTable.body.append(existingSummary);
  }
  const total = node("tr", "pe-total");
  const totalLabel = node("td", "", "JUMLAH PE");
  total.append(totalLabel);
  reportCell(total, summary.hasCalculatedValue ? formatAmount(summary.total) : "", "Jumlah PE");
  summaryTable.body.append(total);
  section.append(summaryTable.table);
  if (filled(summary.description)) {
    paragraphValue(section, summary.description, "");
  }
  body.append(section);
}

function mathGroup(...parts) {
  const group = node("span", "math-group");
  group.append(...parts);
  return group;
}

function mathFraction(numerator, denominator) {
  const fraction = node("span", "math-fraction");
  const top = node("span", "math-numerator");
  const bottom = node("span", "math-denominator");
  top.append(numerator);
  bottom.append(denominator);
  fraction.append(top, bottom);
  return fraction;
}

function mathRoot(...parts) {
  const root = node("span", "math-root");
  const radicand = node("span", "math-radicand");
  radicand.append(...parts);
  root.append(node("span", "math-root-symbol", "√"), radicand);
  return root;
}

function mathRow(...parts) {
  const row = node("div", "math-row");
  row.append(...parts);
  return row;
}

function calculationStep(label) {
  const step = node("div", "calculation-step");
  step.append(node("p", "calculation-label", label));
  return step;
}

function renderPreliminary(body, config, tableIndex = 0) {
  const section = tableIndex === 0
    ? createConfiguredSection(config, "7.0", "PENGIRAAN REKABENTUK AWALAN")
    : node("section", "report-section");
  section.dataset.peCalculation = String(tableIndex);
  const table = summarisePe(record).tables[tableIndex];
  const calculation = calculatePreliminaryDesign(record, tableIndex);
  const peNumber = record.contentsSections.find((item) => item.id === "4.0")?.number;
  const heading = peNumber ? peTableTitle(peNumber, tableIndex, table.name)
    : `Pengiraan PE ${tableIndex + 1}${table.name ? ` (${table.name})` : ""}`;
  section.append(node("h3", "", heading));
  const calculated = calculation.designPeakFlowLps !== null;

  const pe = calculationStep("a) Equivalent Population (PE)");
  pe.append(
    mathRow(
      "PE = ",
      displayValue("span", calculated ? formatAmount(calculation.pe) : "", "total PE"),
      " PE"
    )
  );
  section.append(pe);

  const adwf = calculationStep("b) Average Dry Weather Flow (ADWF)");
  adwf.append(mathRow("ADWF = ", mathFraction("PE x 0.15 x 1000", "24 x 60 x 60")));
  if (calculated) {
    adwf.append(
      mathRow(
        "= ",
        mathFraction(`${formatAmount(calculation.pe)} x 0.15 x 1000`, "24 x 60 x 60")
      ),
      mathRow("= ", node("strong", "math-result", `${formatAmount(calculation.adwfLps, 3)} L/s`))
    );
  } else {
    adwf.append(mathRow("= ", displayValue("span", "", "calculated ADWF"), " L/s"));
  }
  section.append(adwf);

  const pff = calculationStep("c) Peak Flow Factor (PFF)");
  pff.append(
    mathRow(
      "PFF = ",
      displayValue("span", record.design.peakFactorCoefficient, "3.4"),
      " x P",
      node("sup", "", "-0.11")
    )
  );
  if (calculated) {
    pff.append(
      mathRow(
        `= ${formatAmount(calculation.coefficient)} x (${formatAmount(
          calculation.populationThousands,
          3
        )})`,
        node("sup", "", "-0.11")
      ),
      mathRow("= ", node("strong", "math-result", formatAmount(calculation.peakFlowFactor, 3)))
    );
  } else {
    pff.append(mathRow("= ", displayValue("span", "", "calculated PFF")));
  }
  section.append(pff);

  const designFlow = calculationStep("d) Design Peak Flow (Qrequired)");
  designFlow.append(mathRow("Qrequired = ADWF x PFF"));
  if (calculated) {
    designFlow.append(
      mathRow(
        `= ${formatAmount(calculation.adwfLps, 3)} x ${formatAmount(
          calculation.peakFlowFactor,
          3
        )}`
      ),
      mathRow(
        "= ",
        node("strong", "math-result", `${formatAmount(calculation.designPeakFlowLps, 3)} L/s`)
      )
    );
  } else {
    designFlow.append(mathRow("= ", displayValue("span", "", "calculated design peak flow"), " L/s"));
  }
  section.append(designFlow);
  body.append(section);
}

function hydraulicSourceSentence() {
  if (!record.hydraulic.calculationSource) {
    return "[Pilih output pengiraan hidraulik: Excel sheet formula atau perisian komputer (MiTS).]";
  }
  return `Perincian kiraan hidraulik disediakan menggunakan ${HYDRAULIC_SOURCE_LABELS[record.hydraulic.calculationSource]}.`;
}

function hydraulicBasisSentence() {
  if (!record.hydraulic.calculationSource) {
    return "[Pilih kaedah lampiran kiraan: Excel sheet formula atau Computer software (MiTS).]";
  }
  return `Rujuk lembaran lampiran kiraan yang disertakan secara ${HYDRAULIC_SOURCE_LABELS[record.hydraulic.calculationSource]}.`;
}

function renderHydraulic(body, config) {
  const section = createConfiguredSection(config, "8.0", "FORMULA HIDRAULIK");
  section.append(node("p", "hydraulic-source", hydraulicBasisSentence()));

  const formula = HYDRAULIC_FORMULAS[record.hydraulic.formulaId];
  const formulaStatement = node("p");
  if (formula) {
    formulaStatement.textContent =
      `Reka bentuk pembetungan projek ini menggunakan formula ${formula.label} seperti di bawah.`;
  } else {
    formulaStatement.className = "pending-value";
    formulaStatement.textContent = "[Pilih satu formula hidraulik.]";
  }
  section.append(formulaStatement);
  body.append(section);
  if (formula) {
    body.append(renderFormulaDetail(formula));
  }
}

function renderAppendixSummary(body, config) {
  const section = createConfiguredSection(config, "9.0", "LAMPIRAN");
  activeRows(record.appendices, ["letter", "title", "reference"]).forEach((entry) => {
    const paragraph = node("p", "appendix-line");
    paragraph.append(
      node("span", "appendix-line-label", `LAMPIRAN ${entry.letter || "[huruf]"}`)
    );
    const title = node("span", "appendix-line-title", entry.title || "[tajuk lampiran]");
    if (filled(entry.reference)) {
      title.append(` - ${entry.reference}`);
    }
    paragraph.append(title);
    section.append(paragraph);
  });
  body.append(section);
}

function siteValue(value, placeholder) {
  return displayValue("span", value, placeholder);
}

function renderSiteIntroductionSentence(parent) {
  if (record.site.introductionType === "none") {
    return;
  }
  const paragraph = node("p");
  if (record.site.introductionType === "additional-block") {
    paragraph.append(
      "Tapak cadangan projek ini terletak di atas sebahagian ",
      siteValue(record.site.lotNumber, "Lot"),
      ", Daerah ",
      siteValue(record.site.district, "Daerah"),
      ", Mukim ",
      siteValue(record.site.mukim, "Mukim"),
      ", ",
      siteValue(record.site.state, "Negeri"),
      " di dalam kawasan ",
      siteValue(record.site.existingSchoolName, "Nama sekolah"),
      " sedia ada dengan keluasan lot ialah ",
      siteValue(record.site.lotArea, "Keluasan lot"),
      "."
    );
  } else {
    paragraph.append(
      "Tapak cadangan projek ini terletak di atas ",
      siteValue(record.site.lotNumber, "Lot"),
      ", Daerah ",
      siteValue(record.site.district, "Daerah"),
      ", Mukim ",
      siteValue(record.site.mukim, "Mukim"),
      ", ",
      siteValue(record.site.state, "Negeri"),
      " dengan keluasan lot ialah ",
      siteValue(record.site.lotArea, "Keluasan lot"),
      "."
    );
  }
  parent.append(paragraph);
}

function renderIntroduction(body, config) {
  const introduction = createConfiguredSection(config, "1.0", "PENGENALAN");
  const projectTitle = record.cover.projectTitle.trim() || "[Tajuk Projek]";
  const client = record.cover.client.trim() || "[Nama Tetuan]";
  const paragraph = node("p");
  paragraph.append(
    "Cawangan Kejuruteraan Awam Dan Struktur Ibu Pejabat JKR Malaysia telah dilantik sebagai pereka bentuk secara konvensional dalaman bagi mereka bentuk sistem pembetungan bagi projek ",
    node("strong", "", projectTitle),
    " untuk Tetuan ",
    node("strong", "", client),
    "."
  );
  introduction.append(paragraph);
  renderSiteIntroductionSentence(introduction);
  if (filled(record.narrative.introductionAdditional)) {
    paragraphValue(introduction, record.narrative.introductionAdditional, "Masukkan ayat tambahan.");
  }
  body.append(introduction);
}

function renderObjective(body, config) {
  const objective = createConfiguredSection(config, "2.0", "OBJEKTIF");
  paragraphValue(objective, record.narrative.objective, "Masukkan objektif laporan.");
  body.append(objective);
}

function renderExistingSystem(body, config) {
  const history = createConfiguredSection(
    config,
    "5.0",
    "SEJARAH TAPAK DAN SISTEM KUMBAHAN SEDIA ADA"
  );
  if (record.site.existingSystemStatus === "new") {
    history.append(
      node(
        "p",
        "",
        "Tapak projek merupakan tapak baharu dan tidak mempunyai sistem kumbahan sedia ada."
      )
    );
  } else {
    paragraphValue(history, record.narrative.existingSystem, "Masukkan keterangan sistem sedia ada.");
  }
  body.append(history);
}

function renderProposal(body, config) {
  let proposal = createConfiguredSection(config, "6.0", "CADANGAN SISTEM RAWATAN KUMBAHAN PROJEK");
  if (isAppealSubmission(record.cover.reportCode)) {
    const prefix = (config.number || "6.0").split(".")[0];
    const appeal = node("h3", "", `${prefix}.1 Rayuan`);
    appeal.dataset.reportSectionId = "6.0-1";
    proposal.append(appeal);
    paragraphValue(proposal, record.narrative.appeal, "Masukkan rayuan teknikal dan justifikasi.");
    body.append(proposal);
    renderFigures(body, { id: "6.1" });
    proposal = node("section", "report-section");
    const proposed = node("h3", "", `${prefix}.2 Cadangan sistem rawatan`);
    proposed.dataset.reportSectionId = "6.0-2";
    proposal.append(proposed);
  }
  paragraphValue(proposal, record.narrative.proposal, "Masukkan cadangan sistem rawatan.");
  body.append(proposal);
  renderFigures(body, { id: "6.0" });
}

function renderAdditionalSection(body, config) {
  const section = createConfiguredSection(config, config.number || "[NO.]", config.title || "[TAJUK]");
  paragraphValue(section, config.content, "Masukkan kandungan seksyen tambahan.");
  body.append(section);
}

function renderBody() {
  const body = node("section", "print-page body-page body-page-draft");
  activeContentsSections().forEach((config) => {
      if (config.id === "1.0") {
        renderIntroduction(body, config);
      } else if (config.id === "2.0") {
        renderObjective(body, config);
      } else if (config.id === "3.0") {
        renderCriteria(body, config);
      } else if (config.id === "4.0") {
        renderPe(body, config);
      } else if (config.id === "5.0") {
        renderExistingSystem(body, config);
      } else if (config.id === "6.0") {
        renderProposal(body, config);
      } else if (config.id === "7.0") {
        summarisePe(record).tables.forEach((_, index) => renderPreliminary(body, config, index));
      } else if (config.id === "8.0") {
        renderHydraulic(body, config);
      } else if (config.id === "9.0") {
        renderAppendixSummary(body, config);
      } else {
        renderAdditionalSection(body, config);
      }
      if (config.id !== "6.0") renderFigures(body, config);
    });
  return body;
}

function renderFormulaDetail(formula) {
  const detail = node("section", "formula-detail");
  detail.append(node("p", "sheet-kicker", "HYDRAULIC FORMULA DETAIL"), node("h3", "formula-title", formula.label));
  detail.append(renderFormulaEquation(formula));
  detail.append(node("h4", "", "Definition of variables"));
  const variables = node("div", "formula-variables");
  formula.variables.forEach(([symbol, meaning]) => {
    const definition = node("p");
    definition.append(node("strong", "", symbol), ` = ${meaning}`);
    variables.append(definition);
  });
  detail.append(variables);
  detail.append(node("h4", "", "Asas dan aplikasi"));
  detail.append(node("p", "", formula.basis), node("p", "", formula.coefficient));
  detail.append(node("p", "", hydraulicSourceSentence()));
  return detail;
}

function renderFormulaEquation(formula) {
  const expression = node("div", "formula-equation");
  if (formula.id === "hazen-williams") {
    expression.append(mathRow("V = 0.849 C R", node("sup", "", "0.63"), " S", node("sup", "", "0.54")));
  } else if (formula.id === "manning") {
    expression.append(
      mathRow(
        "V = ",
        mathFraction(
          mathGroup("R", node("sup", "", "2/3"), " S", node("sup", "", "1/2")),
          "n"
        )
      )
    );
  } else {
    expression.append(
      mathRow(
        "V = -2",
        mathRoot("2 g D S"),
        " log",
        node("sub", "", "10"),
        " [ ",
        mathFraction(mathGroup("k", node("sub", "", "s")), "3.7 D"),
        " + ",
        mathFraction("2.51 ν", mathGroup("D ", mathRoot("2 g D S"))),
        " ]"
      )
    );
  }
  return expression;
}

function renderAppendixPages() {
  if (!record.contentsSections.some((section) => section.id === "9.0" && section.enabled === "yes")) {
    return [];
  }
  return activeRows(record.appendices, ["letter", "title", "reference"]).map((entry) => {
    const page = node("section", "print-page appendix-page");
    page.append(
      node("p", "appendix-page-label", `LAMPIRAN ${entry.letter || "[HURUF]"}`),
      displayValue("h2", entry.title, "Tajuk lampiran")
    );
    if (filled(entry.reference)) {
      page.append(node("p", "appendix-page-reference", entry.reference));
    }
    return page;
  });
}

function cssString(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function updateContentsPageNumbers() {
  reportDocument.querySelectorAll("[data-contents-target]").forEach((item) => {
    const target = reportDocument.querySelector(
      `[data-report-section-id="${cssString(item.dataset.contentsTarget)}"]`
    );
    const output = item.querySelector(".contents-page-number");
    if (!target || !output) {
      return;
    }
    output.textContent = target.closest(".body-page")?.dataset.pageNumber || "-";
  });
}

function pageFooter(pageNumber) {
  const footer = node("p", "page-footer", String(pageNumber));
  footer.dataset.pageFooter = String(pageNumber);
  return footer;
}

function createBodyPage(pageNumber) {
  const page = node("section", "print-page body-page");
  const content = node("div", "page-content");
  page.dataset.pageNumber = String(pageNumber);
  page.append(content, pageFooter(pageNumber));
  return page;
}

function pageContent(page) {
  return page.querySelector(".page-content") || page;
}

function bodyPageContentLimit(page) {
  const style = window.getComputedStyle(page);
  const paddingTop = Number.parseFloat(style.paddingTop) || 0;
  const paddingBottom = Number.parseFloat(style.paddingBottom) || 0;
  const footerReserve = (page.clientWidth / 210) * 12;
  return Math.max(1, page.clientHeight - paddingTop - paddingBottom - footerReserve);
}

function pageHasContent(page) {
  return Boolean(pageContent(page).children.length);
}

function appendBlockToPage(page, block) {
  const content = pageContent(page);
  content.append(block);
  return content.scrollHeight <= bodyPageContentLimit(page) + 1;
}

function renumberBodyPages(pages) {
  pages.forEach((page, index) => {
    const pageNumber = index + 1;
    page.dataset.pageNumber = String(pageNumber);
    const footer = page.querySelector(".page-footer");
    if (footer) {
      footer.textContent = String(pageNumber);
      footer.dataset.pageFooter = String(pageNumber);
    }
  });
}

function clearAppendixPageNumbers() {
  reportDocument.querySelectorAll(".appendix-page").forEach((page) => {
    page.querySelector(".page-footer")?.remove();
    page.removeAttribute("data-page-number");
  });
}

function paginateRenderedBody() {
  const draft = reportDocument.querySelector(".body-page-draft");
  if (!draft) {
    return;
  }
  const bodyBlocks = Array.from(draft.children);
  const pages = [];
  let currentPage = createBodyPage(1);
  pages.push(currentPage);
  reportDocument.insertBefore(currentPage, draft);

  const nextPage = () => {
    currentPage = createBodyPage(pages.length + 1);
    pages.push(currentPage);
    reportDocument.insertBefore(currentPage, draft);
  };
  let startFresh = false;

  bodyBlocks.forEach((sourceBlock) => {
    if (startFresh) {
      nextPage();
      startFresh = false;
    }
    const block = sourceBlock.cloneNode(true);
    if (appendBlockToPage(currentPage, block)) {
      return;
    }
    pageContent(currentPage).removeChild(block);
    if (pageHasContent(currentPage)) nextPage();
    if (appendBlockToPage(currentPage, block)) {
      return;
    }
    block.remove();

    // Narrative fields can contain many paragraphs inside one DOM paragraph.
    const units = Array.from(block.children).flatMap((child) => {
      if (child.tagName !== "P" || (child.children.length && !child.dataset.formattedSource)) return [child];
      return (child.dataset.formattedSource || child.textContent).split(/\n\s*\n/).filter(Boolean).map((text) => {
        const paragraph = formattedText("p", text);
        paragraph.className = child.className;
        return paragraph;
      });
    });
    let fragment = block.cloneNode(false);
    pageContent(currentPage).append(fragment);
    for (let index = 0; index < units.length; index += 1) {
      const group = [units[index]];
      while (group.at(-1).matches("h2, h3") && index + 1 < units.length) {
        group.push(units[++index]);
      }
      const hadContent = fragment.children.length > 0;
      fragment.append(...group);
      if (pageContent(currentPage).scrollHeight <= bodyPageContentLimit(currentPage) + 1) continue;
      if (hadContent) {
        group.forEach((child) => child.remove());
        nextPage();
        fragment = block.cloneNode(false);
        fragment.removeAttribute("data-report-section-id");
        pageContent(currentPage).append(fragment);
        fragment.append(...group);
      }
    }
    startFresh = true;
  });

  draft.remove();
  renumberBodyPages(pages);
  clearAppendixPageNumbers();
  updateContentsPageNumbers();
}

function waitForAnimationFrame() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(resolve);
  });
}

let paginationReady = Promise.resolve();

function scheduleBodyPagination() {
  const imagesReady = Promise.all(Array.from(reportDocument.querySelectorAll("img"))
    .map((image) => image.decode().catch(() => {})));
  paginationReady = imagesReady.then(waitForAnimationFrame)
    .then(waitForAnimationFrame)
    .then(() => {
      paginateRenderedBody();
    });
  return paginationReady;
}

function renderReport() {
  syncContentSectionNumbers();
  reportDocument.replaceChildren(
    renderCover(),
    renderContents(),
    renderBody(),
    ...renderAppendixPages()
  );
  return scheduleBodyPagination();
}

function figureSectionLabel(id) {
  const sectionId = id === "6.1" ? "6.0" : id;
  const number = record.contentsSections.find((section) => section.id === sectionId)?.number || sectionId;
  const prefix = number.split(".")[0];
  if (id === "6.1") return `${prefix}.1`;
  return id === "6.0" && isAppealSubmission(record.cover.reportCode) ? `${prefix}.2` : number;
}

function renderFigureEditors() {
  editor.querySelectorAll("[data-figure-editor]").forEach((container) => {
    const id = container.dataset.figureEditor;
    const labelId = figureSectionLabel(id);
    const heading = ["6.0", "6.1"].includes(id) && isAppealSubmission(record.cover.reportCode)
      ? `Gambar rajah ${labelId}` : "Gambar rajah";
    container.replaceChildren(node("h3", "editor-subtitle", heading));
    record.figures[id].forEach((figure, index) => {
      const card = node("section", "repeat-card");
      card.append(node("strong", "", figureLabel(labelId, index, record.figures[id].length)));
      const image = node("img", "figure-thumbnail");
      image.src = figure.image;
      image.alt = figure.title || "Gambar rajah";
      if (figure.image) card.append(image);
      const sizeLabel = node("label");
      const sizeText = node("span", "", `Saiz gambar: ${figure.width}%`);
      const size = document.createElement("input");
      size.type = "range";
      size.min = "20";
      size.max = "100";
      size.step = "1";
      size.value = String(figure.width);
      size.dataset.figureSection = id;
      size.dataset.figureIndex = String(index);
      size.dataset.figureKey = "width";
      size.addEventListener("input", () => {
        sizeText.textContent = `Saiz gambar: ${size.value}%`;
      });
      sizeLabel.append(sizeText, size);
      card.append(sizeLabel);
      for (const [key, label] of [["title", "Tajuk gambar"], ["description", "Penerangan gambar rajah"]]) {
        const wrapper = node("label", "", label);
        const input = document.createElement(key === "description" ? "textarea" : "input");
        input.value = figure[key];
        input.dataset.figureSection = id;
        input.dataset.figureIndex = String(index);
        input.dataset.figureKey = key;
        if (key === "description") input.rows = 3;
        wrapper.append(input);
        card.append(wrapper);
      }
      const remove = node("button", "row-remove", "Buang gambar");
      remove.type = "button";
      remove.addEventListener("click", () => {
        record.figures[id].splice(index, 1);
        renderFigureEditors();
        saveAndRender();
      });
      card.append(remove);
      container.append(card);
    });
    const label = node("label", "", "Tambah gambar (JPG / PNG)");
    const upload = document.createElement("input");
    upload.type = "file";
    upload.accept = "image/jpeg,image/png,.jpg,.jpeg,.png";
    upload.multiple = true;
    upload.addEventListener("change", async () => {
      const currentRecord = record;
      upload.disabled = true;
      try {
        const figures = await Promise.all(Array.from(upload.files).map(async (file) => {
          if (!["image/jpeg", "image/png"].includes(file.type)) {
            throw new Error("Sila pilih gambar JPG atau PNG sahaja.");
          }
          const image = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
            reader.readAsDataURL(file);
          });
          const probe = new Image();
          probe.src = image;
          await probe.decode();
          return { image, width: 100, title: "", description: "" };
        }));
        if (record !== currentRecord) return;
        record.figures[id].push(...figures);
        renderFigureEditors();
        saveAndRender("Gambar ditambah");
      } catch (error) {
        window.alert(error.message || "Gambar tidak dapat dimuat naik.");
      } finally {
        upload.disabled = false;
        upload.value = "";
      }
    });
    label.append(upload);
    container.append(label);
  });
}

function renderFigures(body, config) {
  const labelId = figureSectionLabel(config.id);
  const figures = (record.figures[config.id] || []).filter((figure) => figure.image);
  figures.forEach((figure, index) => {
    const block = node("figure", "report-figure");
    const image = node("img");
    image.src = figure.image;
    image.alt = figure.title || figureLabel(labelId, index, figures.length);
    image.style.width = `${figure.width}%`;
    block.append(image, node("figcaption", "", `${figureLabel(labelId, index, figures.length)} : ${figure.title}`));
    body.append(block);
    if (filled(figure.description)) {
      const description = node("div", "report-section figure-description");
      paragraphValue(description, figure.description, "");
      body.append(description);
    }
  });
}

editor.addEventListener("input", (event) => {
  const target = event.target;
  if (target.dataset.figureSection) {
    record.figures[target.dataset.figureSection][Number(target.dataset.figureIndex)][target.dataset.figureKey] =
      target.dataset.figureKey === "width" ? Number(target.value) : target.value;
  } else if (target.dataset.field) {
    setPath(record, target.dataset.field, target.value);
    if (target.dataset.field === "cover.reportCode") {
      syncAppealFields();
      renderFigureEditors();
      renderContentsSectionsEditor();
    }
  } else if (target.dataset.simpleField) {
    const tableRecord = target.closest("[data-pe-table]") ? peRecordForElement(target) : record;
    tableRecord[target.dataset.simpleField] = target.value;
    if (["existingPeEnabled", "includeExistingPeInTotal"].includes(target.dataset.simpleField)) {
      renderPeEditor();
    }
  } else if (target.dataset.hydraulicField) {
    record.hydraulic[target.dataset.hydraulicField] = target.value;
  } else if (target.dataset.siteField) {
    record.site[target.dataset.siteField] = target.value;
    syncSiteFields();
  } else if (target.dataset.designField) {
    record.design[target.dataset.designField] = target.value;
  } else if (target.dataset.array) {
    const row = peRecordForElement(target)[target.dataset.array][Number(target.dataset.index)];
    row[target.dataset.key] = target.value;
    if (target.dataset.key === "premisesId") {
      const option = PE_PREMISES_OPTIONS.find((item) => item.id === target.value);
      row.premises = option?.premises || "";
      row.rate = option?.rate || "";
      row.unit = option?.unit || "";
      renderPeEditor();
    }
  } else if (target.dataset.contentSection !== undefined) {
    const section = record.contentsSections[Number(target.dataset.contentSection)];
    section[target.dataset.key] = target.value;
    if (target.dataset.key === "enabled") {
      syncContentSectionNumbers();
      renderContentsSectionsEditor();
      renderFigureEditors();
    }
  } else {
    return;
  }
  saveAndRender();
});

editor.addEventListener("change", (event) => {
  const target = event.target;
  if (target.dataset.field) {
    storeHistoryEntry(target.dataset.field, target.value);
  }
  if (target.dataset.historyPick && filled(target.value)) {
    setPath(record, target.dataset.historyPick, target.value);
    const field = editor.querySelector(`[data-field="${target.dataset.historyPick}"]`);
    field.value = target.value;
    saveAndRender("Saved entry applied");
  }
});

editor.addEventListener("click", (event) => {
  const addTable = event.target.closest("#addPeTable");
  if (addTable) {
    record.additionalPeTables.push(createPeTable());
    renderPeEditor();
    saveAndRender("Jadual PE ditambah");
    return;
  }
  const removeTable = event.target.closest("[data-remove-pe-table]");
  if (removeTable) {
    const index = Number(removeTable.dataset.removePeTable);
    if (!window.confirm("Buang jadual PE ini dan semua barisnya?")) return;
    record.additionalPeTables.splice(index - 1, 1);
    renderPeEditor();
    saveAndRender("Jadual PE dibuang");
    return;
  }
  const closeDetails = event.target.closest("[data-close-details]");
  if (closeDetails) {
    const details = closeDetails.closest("details");
    if (details) {
      details.open = false;
    }
    return;
  }
  const add = event.target.closest("[data-add]");
  if (add) {
    const arrayName = add.dataset.add;
    const blank = ["peRows", "existingPeRows"].includes(arrayName)
      ? PE_BLANK_ROW
      : CARD_DEFINITIONS[arrayName].blank;
    peRecordForElement(add)[arrayName].push(clone(blank));
    renderCardEditors();
    renderPeEditor();
    saveAndRender();
    return;
  }
  const remove = event.target.closest("[data-remove]");
  if (remove) {
    const arrayName = remove.dataset.remove;
    const tableRecord = peRecordForElement(remove);
    tableRecord[arrayName].splice(Number(remove.dataset.index), 1);
    if (!tableRecord[arrayName].length) {
      const blank = ["peRows", "existingPeRows"].includes(arrayName)
        ? PE_BLANK_ROW
        : CARD_DEFINITIONS[arrayName].blank;
      tableRecord[arrayName].push(clone(blank));
    }
    renderCardEditors();
    renderPeEditor();
    saveAndRender();
    return;
  }
});

document.querySelector("#addContentsSection").addEventListener("click", () => {
  record.contentsSections.push({
    id: `custom-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    number: "",
    title: "",
    enabled: "yes",
    content: ""
  });
  renderContentsSectionsEditor();
  saveAndRender("Additional report section added");
});

contentsSectionsEditor.addEventListener("click", (event) => {
  const remove = event.target.closest("[data-remove-content-section]");
  if (!remove) {
    return;
  }
  record.contentsSections.splice(Number(remove.dataset.removeContentSection), 1);
  renderContentsSectionsEditor();
  saveAndRender("Report section removed");
});

formulaChoice.addEventListener("change", () => {
  const formulaId = formulaChoice.value;
  if (!formulaId || !HYDRAULIC_FORMULAS[formulaId]) {
    record.hydraulic.formulaId = "";
    formulaChoice.value = "";
    renderSelectedFormulas();
    saveAndRender("Formula cleared");
    return;
  }
  record.hydraulic.formulaId = formulaId;
  renderSelectedFormulas();
  saveAndRender("Formula selected");
});

formulaSelection.addEventListener("click", (event) => {
  const remove = event.target.closest("[data-remove-formula]");
  if (!remove) {
    return;
  }
  if (record.hydraulic.formulaId === remove.dataset.removeFormula) {
    record.hydraulic.formulaId = "";
  }
  formulaChoice.value = record.hydraulic.formulaId || "";
  renderSelectedFormulas();
  saveAndRender("Formula removed");
});

document.querySelector("#newRecord").addEventListener("click", () => {
  if (!window.confirm("Start a blank IWK working draft? Saved project copies will not be changed.")) {
    return;
  }
  setActiveProjectId("");
  record = createBlankRecord();
  projectCopyName.value = "";
  populateFields();
  saveAndRender("Blank working draft created");
});

document.querySelector("#saveProjectCopy").addEventListener("click", () => {
  const name = projectCopyNameWithReportCode(
    projectCopyName.value.trim() || record.cover.projectTitle.trim()
  );
  if (!name) {
    window.alert("Insert a project copy name or Tajuk Projek before saving a project copy.");
    return;
  }
  const project = {
    id: `project-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    name,
    record: clone(record),
    updatedAt: new Date().toISOString()
  };
  projectLibrary.unshift(project);
  setActiveProjectId(project.id);
  if (saveProjectLibrary()) {
    projectCopyName.value = "";
    renderProjectLibrary();
    noteSaved("New project copy saved");
  }
});

document.querySelector("#openProjectCopy").addEventListener("click", () => {
  const project = projectLibrary.find((item) => item.id === savedProjectCopies.value);
  if (!project) {
    window.alert("Select a saved project copy to open.");
    return;
  }
  setActiveProjectId(project.id);
  record = normaliseRecord(clone(project.record));
  populateFields();
  saveAndRender("Saved project opened");
});

document.querySelector("#exportRecord").addEventListener("click", () => {
  syncContentSectionNumbers();
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = `${projectCopyFileStem()}.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
  noteSaved("Record exported");
});

document.querySelector("#importRecord").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) {
    return;
  }
  try {
    setActiveProjectId("");
    record = normaliseRecord(JSON.parse(await file.text()));
    projectCopyName.value = file.name.replace(/\.json$/i, "");
    populateFields();
    saveAndRender("Record imported as an unsaved working draft");
  } catch {
    window.alert("The selected file is not a valid IWK template record.");
  } finally {
    event.target.value = "";
  }
});

document.querySelector("#printReport").addEventListener("click", async () => {
  const missing = requiredFieldsMissing(record);
  if (
    missing.length &&
    !window.confirm(
      `This record still has ${missing.length} blank core field(s): ${missing.join(
        ", "
      )}. Continue to the print dialog for a draft PDF?`
    )
  ) {
    return;
  }
  await renderReport();
  await paginationReady;
  const originalTitle = document.title;
  document.title = projectCopyFileStem();
  try {
    window.print();
  } finally {
    document.title = originalTitle;
  }
});

window.addEventListener("resize", () => {
  window.clearTimeout(resizeRenderTimer);
  resizeRenderTimer = window.setTimeout(renderReport, 160);
});

installPasswordGate();
document.querySelectorAll(".editor details").forEach((details) => {
  details.name = "report-settings";
  details.addEventListener("toggle", () => {
    if (details.open) {
      document.querySelectorAll(".editor details[open]").forEach((other) => {
        if (other !== details) {
          other.open = false;
        }
      });
    }
  });
});
installDetailsFooterControls();
populateFields();
renderReport();

editor.querySelectorAll("details").forEach((details) => {
  details.addEventListener("toggle", async () => {
    if (!details.open) {
      return;
    }
    await paginationReady;
    const selector = details.dataset.previewTarget || `[data-report-section-id="${details.dataset.editorSection}"]`;
    const target = reportDocument.querySelector(selector);
    if (!details.open || details.hidden || !target || !window.matchMedia("(min-width: 1161px)").matches) {
      return;
    }
    const heading = details.querySelector("summary");
    const preview = document.querySelector(".preview-shell");
    preview.scrollTo({
      top: preview.scrollTop + target.getBoundingClientRect().top - preview.getBoundingClientRect().top,
      behavior: "smooth"
    });
    window.scrollTo({
      top: window.scrollY + heading.getBoundingClientRect().top - 15,
      behavior: "smooth"
    });
  });
});
