let events = [];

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

function fill(id, values, label = "Tutti") {
    const select = document.getElementById(id);
    select.innerHTML = "";
    select.add(new Option(label, label));
    values.forEach((value) => {
        select.add(new Option(value, value));
    });
    select.onchange = applyFilters;
}

function resetFilters() {
    const currentYear = String(new Date().getFullYear());

    if ([...anno.options].some(o => String(o.value) === currentYear)) {
        anno.value = currentYear;
    } else {
        anno.value = "Tutti";
    }

    mese.value = "Tutti";
    giorno.value = "Tutti";
    sezione.value = "Tutti";
    tipologia.value = "Tutti";
    durata.value = "Tutte";
    descrizione.value = "";

    applyFilters();
}

function init() {
    fill("anno", [...new Set(events.map(e => e.anno))].sort());
    fill("mese", [...new Set(events.map(e => e.mese_nome))]);
    fill("giorno", [...new Set(events.map(e => e.giorno))].sort((a, b) => a - b));
    fill("sezione", [...new Set(events.map(e => e.organizer))].sort());
    fill("tipologia", [...new Set(events.map(e => e.tipologia_descrizione))].sort());

    descrizione.oninput = applyFilters;
    durata.onchange = applyFilters;

    document.getElementById("resetFilters")
        .addEventListener("click", resetFilters);

    const currentYear = String(new Date().getFullYear());

    if ([...anno.options].some(o => String(o.value) === currentYear)) {
        anno.value = currentYear;
    } else {
        anno.value = "Tutti";
    }
}

function applyFilters() {
    let results = events.filter((event) => {
        if (anno.value !== "Tutti" && String(event.anno) !== anno.value) return false;
        if (mese.value !== "Tutti" && event.mese_nome !== mese.value) return false;
        if (giorno.value !== "Tutti" && String(event.giorno) !== giorno.value) return false;
        if (sezione.value !== "Tutti" && event.organizer !== sezione.value) return false;
        if (tipologia.value !== "Tutti" && event.tipologia_descrizione !== tipologia.value) return false;
        if (descrizione.value && !(event.descrizione || "").toLowerCase().includes(descrizione.value.toLowerCase())) return false;

        const duration = event.durata_giorni;
        if (durata.value === "1 giorno" && duration !== 1) return false;
        if (durata.value === "2+ giorni" && duration < 2) return false;
        if (durata.value === "3+ giorni" && duration < 3) return false;
        if (durata.value === "5+ giorni" && duration < 5) return false;

        return true;
    });

    results.sort((a, b) => a.data_inizio.localeCompare(b.data_inizio));

    const tbody = document.querySelector("#tbl tbody");
    tbody.innerHTML = "";

    results.forEach((event) => {
        const tr = document.createElement("tr");

        if (event.durata_giorni >= 5) tr.className = "verylong";
        else if (event.durata_giorni >= 2) tr.className = "long";

        tr.innerHTML = `
            <td>${formatDate(event.data_inizio)}</td>
            <td>${event.durata_giorni}g</td>
            <td>${event.descrizione}</td>
            <td>${event.organizer}</td>
            <td>${event.tipologia_descrizione}</td>
            <td>${event.difficolta || ""}</td>
            <td><a href="${event.link}" target="_blank">Apri</a></td>`;

        tbody.appendChild(tr);
    });

    count.textContent = `Eventi mostrati: ${results.length}`;
}

load();
