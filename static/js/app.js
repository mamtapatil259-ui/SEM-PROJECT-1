const fileInput = document.getElementById("fileInput");
const statusBox = document.getElementById("status");

async function uploadFile(file) {
  statusBox.textContent = "Uploading and analyzing dataset...";
  const formData = new FormData();
  formData.append("file", file);
  try {
    const response = await fetch("/api/upload", { method: "POST", body: formData });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Upload failed.");
    statusBox.textContent = `Dataset ready: ${result.rows.toLocaleString()} rows × ${result.columns} columns.`;
    setTimeout(() => window.location.href = "/dashboard", 500);
  } catch (error) { statusBox.textContent = "Error: " + error.message; }
}

fileInput.addEventListener("change", () => {
  if (fileInput.files.length) uploadFile(fileInput.files[0]);
});

async function loadSample() {
  const text = document.getElementById("sampleData").value.trim();
  statusBox.textContent = "Processing sample data...";
  try {
    const response = await fetch("/api/sample", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({text}) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not process sample data.");
    statusBox.textContent = `Sample ready: ${result.rows} rows × ${result.columns} columns.`;
    setTimeout(() => window.location.href = "/dashboard", 500);
  } catch (error) { statusBox.textContent = "Error: " + error.message; }
}
