let datasetRows = [];
let datasetColumns = [];
let graphCounter = 0;

async function getJSON(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

async function loadDashboard() {
  try {
    const data = await getJSON("/api/data");
    datasetRows = data.rows;
    datasetColumns = data.columns;
    document.getElementById("filename").textContent = `${escapeHtml(data.filename || "Dataset")} · ${Number(data.total_rows).toLocaleString()} records`;
    renderTable();
    await refreshAll();
    if (!document.querySelector(".graph-widget")) addGraphWidget();
  } catch (error) { showStatus(error.message, true); }
}

async function refreshAll() {
  await Promise.all([loadKpis(), loadSummary(), loadInsights(), loadProfile()]);
  document.querySelectorAll(".graph-widget").forEach(widget => updateWidgetOptions(widget));
  if (document.querySelector(".graph-widget")) await buildAllCharts();
}

async function loadKpis() {
  const kpis = await getJSON("/api/kpis");
  document.getElementById("kpis").innerHTML = kpis.map(kpi => `
    <div class="card"><div class="card-label">${escapeHtml(kpi.label)}</div><div class="card-value">${formatNumber(kpi.value)}</div><div class="card-foot">Live calculation</div></div>`).join("");
}

async function loadSummary() {
  const s = await getJSON("/api/summary");
  document.getElementById("summary").innerHTML = [
    ["Total Rows", s.rows], ["Total Columns", s.columns], ["Missing Values", s.missing_values],
    ["Duplicate Rows", s.duplicates], ["Numeric Columns", s.numeric_columns], ["Categorical Columns", s.categorical_columns]
  ].map(([label, value]) => `<span><b>${escapeHtml(label)}</b><strong>${formatNumber(value)}</strong></span>`).join("");
}

async function loadProfile() {
  const result = await getJSON("/api/profile");
  document.getElementById("profileTable").innerHTML = result.profiles.map(p => `
    <div class="profile-card"><div class="profile-name">${escapeHtml(p.name)}</div><div class="profile-meta"><span>${escapeHtml(p.type)}</span><span>${p.unique} unique</span><span>${p.missing} missing</span></div>${p.type === "numeric" ? `<small>Mean ${formatNumber(p.mean)} · Min ${formatNumber(p.min)} · Max ${formatNumber(p.max)}</small>` : ""}</div>`).join("");
}

async function loadInsights() {
  const result = await getJSON("/api/insights");
  document.getElementById("insights").innerHTML = result.insights.map(x => `<li>${escapeHtml(x)}</li>`).join("");
}

function numericColumns() {
  return datasetColumns.filter(c => datasetRows.some(r => typeof r[c] === "number"));
}

function updateWidgetOptions(widget) {
  const x = widget.querySelector(".graph-x");
  const y = widget.querySelector(".graph-y");
  const oldX = x.value, oldY = y.value;
  x.innerHTML = datasetColumns.map(c => `<option value="${escapeAttr(c)}">${escapeHtml(c)}</option>`).join("");
  y.innerHTML = `<option value="">None</option>` + datasetColumns.map(c => `<option value="${escapeAttr(c)}">${escapeHtml(c)}</option>`).join("");
  if (datasetColumns.includes(oldX)) x.value = oldX;
  else if (datasetColumns.length) x.value = datasetColumns[0];
  if (datasetColumns.includes(oldY)) y.value = oldY;
  else { const nums = numericColumns(); if (nums.length) y.value = nums[0]; }
}

function addGraphWidget() {
  graphCounter += 1;
  const id = `graph-${graphCounter}`;
  const box = document.createElement("div");
  box.className = "panel graph-widget";
  box.dataset.id = id;
  box.innerHTML = `
    <div class="graph-head"><div><h3>Visualization ${graphCounter}</h3><span>Choose the fields and chart type.</span></div><button class="text-danger" onclick="removeGraphWidget('${id}')">Remove</button></div>
    <div class="graph-controls">
      <label>Chart Type<select class="graph-type"><option value="bar">Bar</option><option value="line">Line</option><option value="area">Area</option><option value="scatter">Scatter</option><option value="histogram">Histogram</option><option value="pie">Pie</option></select></label>
      <label>X-Axis<select class="graph-x"></select></label>
      <label>Y-Axis<select class="graph-y"></select></label>
      <label>Title<input class="graph-title" value="Sales Performance Overview"></label>
      <button class="button" onclick="buildChart(this.closest('.graph-widget'))">Generate Chart</button>
    </div>
    <div class="chart" id="${id}-chart"></div>`;
  document.getElementById("graphs").appendChild(box);
  updateWidgetOptions(box);
  buildChart(box);
}

function removeGraphWidget(id) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) el.remove();
}

async function buildAllCharts() {
  for (const widget of document.querySelectorAll(".graph-widget")) await buildChart(widget);
}

async function buildChart(widget) {
  if (!widget) return;
  const chartType = widget.querySelector(".graph-type").value;
  const x = widget.querySelector(".graph-x").value;
  const y = widget.querySelector(".graph-y").value;
  const title = widget.querySelector(".graph-title").value;
  try {
    const figure = await getJSON("/api/chart", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({chart_type:chartType,x,y,title})});
    Plotly.react(widget.querySelector(".chart"), figure.data, figure.layout, {responsive:true, displaylogo:false});
  } catch (error) { widget.querySelector(".chart").innerHTML = `<div class="chart-error">${escapeHtml(error.message)}</div>`; }
}

async function cleanData() {
  if (!confirm("Clean the current dataset? This removes duplicates and trims text by default.")) return;
  try {
    const result = await getJSON("/api/clean", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({remove_duplicates:true,trim_strings:true,fill_numeric:false,drop_null_rows:false})});
    showStatus(`Cleaned: ${result.report.rows_before} → ${result.report.rows_after} rows.`, false);
    await reloadDataAndAnalysis();
  } catch (error) { showStatus(error.message, true); }
}

async function saveCell(cell) {
  const rowIndex = Number(cell.dataset.row);
  const column = cell.dataset.column;
  const value = cell.textContent.trim();
  try {
    await getJSON("/api/cell", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({row_index:rowIndex,column,value})});
    cell.classList.add("saved");
    setTimeout(() => cell.classList.remove("saved"), 800);
    showStatus(`Saved ${column} at row ${rowIndex + 1}. Analysis updated.`, false);
    await reloadDataAndAnalysis(false);
  } catch (error) {
    showStatus(error.message, true);
    await reloadDataAndAnalysis(false);
  }
}

function renderTable(rows = datasetRows) {
  const head = document.getElementById("tableHead");
  const body = document.getElementById("tableBody");
  head.innerHTML = `<tr><th>#</th>${datasetColumns.map(c => `<th>${escapeHtml(c)}</th>`).join("")}<th>Action</th></tr>`;
  body.innerHTML = rows.map(row => {
    const index = datasetRows.indexOf(row);
    return `<tr><td class="row-number">${index + 1}</td>${datasetColumns.map(c => `<td class="editable-cell" contenteditable="true" data-row="${index}" data-column="${escapeAttr(c)}" title="Edit and press Enter">${escapeHtml(row[c] ?? "")}</td>`).join("")}<td><button class="delete-row" onclick="deleteRow(${index})">Delete</button></td></tr>`;
  }).join("");
  body.querySelectorAll(".editable-cell").forEach(cell => {
    cell.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); cell.blur(); } });
    cell.addEventListener("blur", () => saveCell(cell));
  });
}

function filterRows() {
  const q = document.getElementById("searchInput").value.toLowerCase();
  const filtered = datasetRows.filter(row => Object.values(row).some(v => String(v ?? "").toLowerCase().includes(q)));
  renderTable(filtered);
}

async function addRow() {
  const values = {};
  datasetColumns.forEach(c => values[c] = "");
  try {
    await getJSON("/api/row", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({action:"add",values})});
    await reloadDataAndAnalysis();
    showStatus("New row added. Edit its cells to enter data.", false);
  } catch (error) { showStatus(error.message, true); }
}

async function deleteRow(index) {
  if (!confirm(`Delete row ${index + 1}?`)) return;
  try {
    await getJSON("/api/row", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({action:"delete",row_index:index})});
    await reloadDataAndAnalysis();
    showStatus("Row deleted. Analysis updated.", false);
  } catch (error) { showStatus(error.message, true); }
}

async function reloadDataAndAnalysis(render = true) {
  const data = await getJSON("/api/data");
  datasetRows = data.rows;
  datasetColumns = data.columns;
  document.getElementById("filename").textContent = `${escapeHtml(data.filename || "Dataset")} · ${Number(data.total_rows).toLocaleString()} records`;
  if (render) renderTable();
  await refreshAll();
}

async function loadMLSummary() {
  const result = await getJSON("/api/ml-summary");
  const container = document.getElementById("mlResult");
  if (!result.available) { container.innerHTML = `<p>${escapeHtml(result.message)}</p>`; return; }
  container.innerHTML = `<p><b>Algorithm:</b> ${escapeHtml(result.algorithm)}</p><p><b>Clusters:</b> ${result.clusters}</p><p><b>Features:</b> ${result.features.map(escapeHtml).join(", ")}</p><div class="cluster-list">${Object.entries(result.cluster_counts).map(([k,v]) => `<span>Cluster ${k}: <b>${v}</b> records</span>`).join("")}</div>`;
}

function downloadData(format) { window.location.href = `/api/download/${format}`; }
function exportForPowerBI() { window.location.href = "/api/powerbi/export"; }
function showStatus(message, error = false) { const el = document.getElementById("editStatus"); if (el) { el.textContent = message; el.className = "status " + (error ? "error" : "success"); } }
function formatNumber(v) { if (v === null || v === undefined || Number.isNaN(Number(v))) return "—"; return Number(v).toLocaleString(undefined,{maximumFractionDigits:2}); }
function escapeHtml(value) { return String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"); }
function escapeAttr(value) { return escapeHtml(value).replaceAll("`","&#096;"); }

document.querySelectorAll(".step").forEach(btn => btn.addEventListener("click", () => document.getElementById(btn.dataset.target)?.scrollIntoView({behavior:"smooth",block:"start"})));
document.getElementById("dashboardFileInput")?.addEventListener("change", async e => {
  if (!e.target.files.length) return;
  const fd = new FormData(); fd.append("file", e.target.files[0]);
  try { const result = await getJSON("/api/upload", {method:"POST",body:fd}); showStatus(`Loaded ${result.filename}: ${result.rows} rows × ${result.columns} columns.`, false); await reloadDataAndAnalysis(); } catch(error) { showStatus(error.message,true); }
});

window.addEventListener("load", loadDashboard);
