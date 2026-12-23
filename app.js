let events = [];
let filteredEvents = [];
const selectedEventIds = new Set();
const allValue = "Tutti";
const utf8Encoder = new TextEncoder();
const TIPOLOGIA_ICS_COLORI = {
    "AG": "yellow",
    "EAI": "powderblue",
    "EEA": "darkseagreen",
    "ESC": "seagreen",
    "F/B": "orange",
    "JUN": "moccasin",
    "MTB": "lightsalmon",
    "SCI": "lightsteelblue",
    "SEN": "darkslategray",
    "SPE": "darkgoldenrod",
    "TOR": "darkslateblue",
    "***": "deepskyblue"
};

const filters = {
    year: document.getElementById("anno"),
    month: document.getElementById("mese"),
    day: document.getElementById("giorno"),
    section: document.getElementById("sezione"),
    type: document.getElementById("tipologia"),
    duration: document.getElementById("durata"),
    description: document.getElementById("descrizione")
};

const exportButton = document.getElementById("exportCalendar");
const exportTooltip = document.getElementById("exportTooltip");
const selectAllCheckbox = document.getElementById("selectAllEvents");
const count = document.getElementById("count");
const selectedCount = document.getElementById("selectedCount");
const tbody = document.querySelector("#tbl tbody");

function formatDate(dateString) {
    const d = new Date(dateString);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
}

async function load() {
    events = await (await fetch("eventi.json")).json();
    init();
    applyFilters();
}

function fill(id, values, label = allValue) {
    const select = document.getElementById(id);
    select.innerHTML = "";
    select.add(new Option(label, label));
    values.forEach((value) => {
        select.add(new Option(value, value));
    });
    select.addEventListener("change", filtersChanged);
}

function resetFilters() {
    const currentYear = String(new Date().getFullYear());

    if ([...filters.year.options].some(o => String(o.value) === currentYear)) {
        filters.year.value = currentYear;
    } else {
        filters.year.value = allValue;
    }

    filters.month.value = allValue;
    filters.day.value = allValue;
    filters.section.value = allValue;
    filters.type.value = allValue;
    filters.duration.value = "Tutte";
    filters.description.value = "";

    filtersChanged();
}

function init() {
    fill("anno", [...new Set(events.map(e => e.anno))].sort());
    fill("mese", [...new Set(events.map(e => e.mese_nome))]);
    fill("giorno", [...new Set(events.map(e => e.giorno))].sort((a, b) => a - b));
    fill("sezione", [...new Set(events.map(e => e.organizer))].sort());
    fill("tipologia", [...new Set(events.map(e => e.tipologia_descrizione))].sort());

    updateDayFilterAvailability();
    filters.description.addEventListener("input", filtersChanged);
    filters.duration.addEventListener("change", filtersChanged);
    document.getElementById("resetFilters").addEventListener("click", resetFilters);
    exportButton.addEventListener("click", exportSelectedEvents);
    selectAllCheckbox.addEventListener("change", () => {
        filteredEvents.forEach((event) => {
            const eventId = String(event.event_id);
            if (selectAllCheckbox.checked) selectedEventIds.add(eventId);
            else selectedEventIds.delete(eventId);
        });
        applyFilters();
    });

    const currentYear = String(new Date().getFullYear());
    if ([...filters.year.options].some(o => String(o.value) === currentYear)) {
        filters.year.value = currentYear;
    } else {
        filters.year.value = allValue;
    }
}

function getActiveFilterValues() {
    const active = [];
    if (filters.month.value !== allValue) active.push(filters.month.value);
    if (filters.day.value !== allValue) active.push(filters.day.value);
    if (filters.section.value !== allValue) active.push(filters.section.value);
    if (filters.type.value !== allValue) active.push(filters.type.value);
    if (filters.duration.value !== "Tutte") active.push(filters.duration.value);
    if (filters.description.value.trim()) {
        active.push(filters.description.value.trim());
    }
    return active;
}

function hasExportRefiningFilter() {
    return filters.month.value !== allValue ||
        filters.day.value !== allValue ||
        filters.section.value !== allValue ||
        filters.type.value !== allValue ||
        filters.duration.value !== "Tutte";
}

function updateDayFilterAvailability() {
    const monthIsAll = filters.month.value === allValue;
    filters.day.disabled = monthIsAll;
    if (monthIsAll) filters.day.value = allValue;
}

function filtersChanged() {
    updateDayFilterAvailability();
    selectedEventIds.clear();
    applyFilters();
}

function applyFilters() {
    filteredEvents = events.filter((event) => {
        if (filters.year.value !== allValue && String(event.anno) !== filters.year.value) return false;
        if (filters.month.value !== allValue && event.mese_nome !== filters.month.value) return false;
        if (filters.day.value !== allValue && String(event.giorno) !== filters.day.value) return false;
        if (filters.section.value !== allValue && event.organizer !== filters.section.value) return false;
        if (filters.type.value !== allValue && event.tipologia_descrizione !== filters.type.value) return false;
        if (filters.description.value &&
            !(event.descrizione || "").toLowerCase().includes(filters.description.value.toLowerCase())) {
            return false;
        }

        const duration = event.durata_giorni;
        if (filters.duration.value === "1 giorno" && duration !== 1) return false;
        if (filters.duration.value === "2+ giorni" && duration < 2) return false;
        if (filters.duration.value === "3+ giorni" && duration < 3) return false;
        if (filters.duration.value === "5+ giorni" && duration < 5) return false;

        return true;
    });

    filteredEvents.sort((a, b) => a.data_inizio.localeCompare(b.data_inizio));
    tbody.innerHTML = "";

    filteredEvents.forEach((event) => {
        const tr = document.createElement("tr");
        if (event.durata_giorni >= 5) tr.className = "verylong";
        else if (event.durata_giorni >= 2) tr.className = "long";

        const checkboxCell = document.createElement("td");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = selectedEventIds.has(String(event.event_id));
        checkbox.setAttribute("aria-label", `Seleziona ${event.descrizione}`);
        checkbox.addEventListener("change", () => {
            const eventId = String(event.event_id);
            if (checkbox.checked) selectedEventIds.add(eventId);
            else selectedEventIds.delete(eventId);
            updateExportButton();
        });
        checkboxCell.appendChild(checkbox);
        tr.appendChild(checkboxCell);

        const dateCell = document.createElement("td");
        const formattedDate = formatDate(event.data_inizio);
        dateCell.append(document.createTextNode(formattedDate.slice(0, -4)));
        const century = document.createElement("span");
        century.className = "desktop-only";
        century.textContent = formattedDate.slice(-4, -2);
        dateCell.append(century, document.createTextNode(formattedDate.slice(-2)));
        tr.appendChild(dateCell);
        appendTextCell(tr, `${event.durata_giorni}g`);
        appendTextCell(tr, event.descrizione);
        appendTextCell(tr, event.organizer);
        appendTextCell(tr, event.tipologia_descrizione);
        appendTextCell(tr, event.difficolta || "");

        const linkCell = document.createElement("td");
        const link = document.createElement("a");
        link.href = event.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Apri";
        linkCell.appendChild(link);
        tr.appendChild(linkCell);

        tbody.appendChild(tr);
    });

    count.textContent = `Eventi mostrati: ${filteredEvents.length}`;
    updateExportButton();
}

function appendTextCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value == null ? "" : String(value);
    row.appendChild(cell);
}

function updateExportButton() {
    const selectionCount = filteredEvents.filter(event =>
        selectedEventIds.has(String(event.event_id))
    ).length;
    selectedCount.textContent = `Eventi selezionati: ${selectionCount}`;
    selectAllCheckbox.checked = filteredEvents.length > 0 && selectionCount === filteredEvents.length;
    selectAllCheckbox.indeterminate = selectionCount > 0 && selectionCount < filteredEvents.length;
    selectAllCheckbox.disabled = filteredEvents.length === 0;
    const hasSelection = selectionCount > 0;
    const hasRefiningFilter = hasExportRefiningFilter();
    exportButton.disabled = !hasSelection || !hasRefiningFilter;
    const message = !hasSelection
        ? "Seleziona almeno un evento da esportare"
        : !hasRefiningFilter
            ? "Seleziona almeno un filtro oltre ad Anno e Descrizione"
            : "";

    if (message) {
        exportTooltip.title = message;
        exportTooltip.setAttribute("aria-label", message);
        exportTooltip.tabIndex = 0;
    } else {
        exportTooltip.removeAttribute("title");
        exportTooltip.removeAttribute("aria-label");
        exportTooltip.tabIndex = -1;
    }
}

function escapeIcsText(value) {
    return String(value == null ? "" : value)
        .replace(/\\/g, "\\\\")
        .replace(/\r\n|\r|\n/g, "\\n")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,");
}

function foldIcsLine(line) {
    let folded = "";
    let lineBytes = 0;

    for (const character of line) {
        const characterBytes = utf8Encoder.encode(character).length;
        if (lineBytes + characterBytes > 75) {
            folded += "\r\n ";
            lineBytes = 1;
        }
        folded += character;
        lineBytes += characterBytes;
    }

    return folded;
}

function formatIcsDateTime(dateString, time) {
    return `${dateString.replace(/-/g, "")}T${time}`;
}

function buildCalendarIcs(selectedEvents) {
    const dtstamp = new Date().toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}Z$/, "Z");
    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//CAI Toscana//Calendario Escursioni//IT",
        "CALSCALE:GREGORIAN"
    ];

    selectedEvents.forEach((event) => {
        const details = [
            `Sezione: ${event.organizer}`,
            `Tipologia: ${event.tipologia_descrizione}`
        ];
        if (event.difficolta) details.push(`Difficoltà: ${event.difficolta}`);
        if (event.durata_giorni > 1) details.push(`Durata: ${event.durata_giorni} giorni`);
        const eventLink = String(event.link || "").replace(/[\r\n]/g, "");
        if (eventLink) details.push("", `Link:  ${eventLink}`);

        const eventLines = [
            "BEGIN:VEVENT",
            `UID:event-${event.event_id}@calendar-cai-toscana`,
            `DTSTAMP:${dtstamp}`,
            foldIcsLine(`SUMMARY:${escapeIcsText(event.descrizione)}`),
            `DTSTART:${formatIcsDateTime(event.data_inizio, "070000")}`,
            `DTEND:${formatIcsDateTime(event.data_fine, "190000")}`,
            foldIcsLine(`DESCRIPTION:${escapeIcsText(details.join("\n"))}`),
            foldIcsLine(`URL:${eventLink}`),
            foldIcsLine(`CATEGORIES:${escapeIcsText(event.tipologia_descrizione)}`)
        ];
        const eventColor = TIPOLOGIA_ICS_COLORI[event.tipologia_id];
        if (eventColor) eventLines.push(`COLOR:${eventColor}`);
        eventLines.push(
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            "DESCRIPTION:Promemoria evento",
            "TRIGGER:-P5DT13H",
            "END:VALARM",
            "END:VEVENT"
        );
        lines.push(...eventLines);
    });

    lines.push("END:VCALENDAR");
    return lines.join("\r\n") + "\r\n";
}

function sanitizeFilenamePart(value) {
    return String(value)
        .trim()
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^[.-]+|[.-]+$/g, "")
        .slice(0, 30) || "Filtro";
}

function buildFilename() {
    const year = sanitizeFilenamePart(filters.year.value);
    const filterParts = getActiveFilterValues().map(sanitizeFilenamePart);
    const filterSuffix = filterParts.length ? `_${filterParts.join("_")}` : "";
    return `Cai_Toscana_${year}${filterSuffix}.ics`;
}

function exportSelectedEvents() {
    const selectedEvents = filteredEvents.filter(event =>
        selectedEventIds.has(String(event.event_id))
    );
    if (!selectedEvents.length || !hasExportRefiningFilter()) {
        updateExportButton();
        return;
    }

    const calendar = buildCalendarIcs(selectedEvents);
    const blob = new Blob([calendar], { type: "text/calendar;charset=utf-8" });
    const downloadUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = downloadUrl;
    downloadLink.download = buildFilename();
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    URL.revokeObjectURL(downloadUrl);
}

load();
