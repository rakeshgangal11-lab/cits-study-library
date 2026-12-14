/* CITS STUDY PORTAL - AUTOMATIC GOOGLE DRIVE PDF LISTING */

// Public, read-only Apps Script Web App endpoint supplied by the site owner.
const DRIVE_API_URL = "https://script.google.com/macros/s/AKfycbzB0AnIXnDBF0evCI5P8NkFu4My2pMU69Rmoj9N_QRpH3CrlsnAawdOHKCVYcBqoyc7/exec";

const subjects = [
  {
    id: "methodology",
    apiId: "trade-methodology",
    driveFolderUrl: "https://drive.google.com/drive/folders/1GktjbjbUsibobcVzlmequrkg7acZgK-2?usp=drive_link",
    name: "Trade Methodology",
    icon: "📘",
    color: "#eaf0ff",
    description: "Teaching methods, instructional techniques and learning resources.",
    materials: []
  },
  {
    id: "soft-skill",
    apiId: "soft-skill",
    driveFolderUrl: "https://drive.google.com/drive/folders/19Vy6OM09ZmQ1CqGYZ5o9x5QYUnE_LzL8?usp=drive_link",
    name: "Soft Skill",
    icon: "🤝",
    color: "#e8f7f0",
    description: "Communication, teamwork, professional behaviour and employability skills.",
    materials: []
  },
  {
    id: "trade-theory",
    apiId: "trade-theory",
    driveFolderUrl: "https://drive.google.com/drive/folders/12adpQIah95S8pKSipkZGDq28LS7o6X1X?usp=drive_link",
    name: "Trade Theory",
    icon: "📚",
    color: "#fff4e5",
    description: "Trade concepts, technical knowledge and Information Sheets.",
    materials: []
  },
  {
    id: "trade-practical",
    apiId: "trade-practical",
    driveFolderUrl: "https://drive.google.com/drive/folders/1zEyzraNeEJiNIF_CjRpuTIUNBAa_BaY4?usp=drive_link",
    name: "Trade Practical",
    icon: "🛠️",
    color: "#f2eaff",
    description: "Practical training resources, Job Sheets and Operation Sheets.",
    materials: []
  }
];

const homeView = document.getElementById("homeView");
const subjectView = document.getElementById("subjectView");
const searchView = document.getElementById("searchView");
const emptyView = document.getElementById("emptyView");
const subjectGrid = document.getElementById("subjectGrid");
const searchInput = document.getElementById("searchInput");
let activeSubject = null;
let driveLoadError = "";
let driveLoading = true;

function allMaterials() {
  return subjects.flatMap(subject =>
    subject.materials.map(material => ({ ...material, subjectName: subject.name, subjectId: subject.id }))
  );
}

function showOnly(view) {
  [homeView, subjectView, searchView, emptyView].forEach(section => section.classList.add("hidden"));
  view.classList.remove("hidden");
}

function renderSubjects() {
  subjectGrid.innerHTML = "";
  subjects.forEach(subject => {
    const card = document.createElement("button");
    card.className = "subject-card";
    card.type = "button";
    card.innerHTML = `
      <span class="subject-icon" style="background:${subject.color}">${subject.icon}</span>
      <h3>${escapeHTML(subject.name)}</h3>
      <p>${escapeHTML(subject.description)}</p>
      <span class="arrow" aria-hidden="true">↗</span>`;
    card.addEventListener("click", () => openSubject(subject.id));
    subjectGrid.appendChild(card);
  });
  document.getElementById("subjectCount").textContent = `${subjects.length} subjects`;
}

function openSubject(subjectId) {
  activeSubject = subjects.find(subject => subject.id === subjectId);
  if (!activeSubject) return;
  document.getElementById("detailIcon").textContent = activeSubject.icon;
  document.getElementById("detailIcon").style.background = activeSubject.color;
  document.getElementById("detailTitle").textContent = activeSubject.name;
  document.getElementById("detailDescription").textContent = activeSubject.description;
  const driveAction = document.getElementById("subjectDriveAction");
  const driveLink = document.getElementById("subjectDriveLink");
  if (activeSubject.driveFolderUrl) {
    driveLink.href = activeSubject.driveFolderUrl;
    driveAction.classList.remove("hidden");
  } else {
    driveAction.classList.add("hidden");
  }
  document.getElementById("typeFilter").value = "all";
  renderMaterials(activeSubject.materials, document.getElementById("materialList"));
  showOnly(subjectView);
  searchInput.value = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderMaterials(materials, target) {
  target.innerHTML = "";
  if (!materials.length) {
    const message = driveLoading
      ? "Connecting to Google Drive and loading PDFs..."
      : (driveLoadError || "No PDF files were found in this subject folder yet.");
    target.innerHTML = `<div class="empty-state"><div class="empty-icon">📂</div><h2>${driveLoading ? "Loading study materials" : "No files found"}</h2><p>${escapeHTML(message)}</p></div>`;
    return;
  }
  materials.forEach(material => {
    const hasLink = material.url && material.url.startsWith("https://");
    const row = document.createElement("article");
    row.className = "material-card";
    row.innerHTML = `
      <div class="file-icon">PDF</div>
      <div class="material-info">
        <h4>${escapeHTML(material.title)}</h4>
        <div class="material-meta">
          <span class="pill">${escapeHTML(material.type || "Other")}</span>
          <span>${escapeHTML(material.chapter || material.folderPath || "General")}</span>
          ${material.subjectName ? `<span>· ${escapeHTML(material.subjectName)}</span>` : ""}
        </div>
      </div>
      ${hasLink
        ? `<a class="open-button" href="${escapeAttribute(material.url)}" target="_blank" rel="noopener noreferrer">Open file ↗</a>`
        : `<span class="open-button disabled" aria-label="Link not added">Coming soon</span>`}`;
    target.appendChild(row);
  });
}

function loadDriveMaterials() {
  driveLoading = true;
  const callbackName = "citsDriveCallback";
  const script = document.createElement("script");
  const timeout = window.setTimeout(() => {
    cleanup();
    finishDriveLoad("Could not connect to Google Drive. Check your Apps Script deployment and try refreshing.");
  }, 20000);

  function cleanup() {
    window.clearTimeout(timeout);
    script.remove();
    try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; }
  }

  window[callbackName] = function (response) {
    cleanup();
    if (!response || response.success !== true || !Array.isArray(response.files)) {
      finishDriveLoad(response && response.error ? response.error : "Google Drive returned an unexpected response.");
      return;
    }

    subjects.forEach(subject => { subject.materials = []; });
    response.files.forEach(file => {
      // Match the Apps Script subjectId to this website subject.
      const subject = subjects.find(item => item.apiId === file.subjectId || item.id === file.subjectId);
      if (!subject) return;
      const fileName = String(file.name || "Study material.pdf");
      const title = fileName.replace(/\.pdf$/i, "");
      const chapterMatch = title.match(/chapter\s*[-_#]?\s*\d+[^.]*/i);
      subject.materials.push({
        title,
        chapter: chapterMatch ? chapterMatch[0].replace(/[_-]+/g, " ") : (file.folderPath || "General"),
        folderPath: file.folderPath || "",
        type: file.materialType || "Other",
        url: file.viewUrl || "",
        previewUrl: file.previewUrl || "",
        modifiedTime: file.modifiedTime || ""
      });
    });

    subjects.forEach(subject => subject.materials.sort((a, b) => a.title.localeCompare(b.title)));
    finishDriveLoad("");
  };

  script.onerror = function () {
    cleanup();
    finishDriveLoad("The Google Drive API could not be loaded. Check that the Web App is deployed for Anyone.");
  };
  script.src = DRIVE_API_URL + "?callback=" + callbackName + "&t=" + Date.now();
  document.head.appendChild(script);
}

function finishDriveLoad(errorMessage) {
  driveLoading = false;
  driveLoadError = errorMessage || "";
  if (activeSubject) {
    const type = document.getElementById("typeFilter").value;
    const list = type === "all" ? activeSubject.materials : activeSubject.materials.filter(item => item.type === type);
    renderMaterials(list, document.getElementById("materialList"));
  }
  if (searchInput.value.trim()) runSearch(searchInput.value);
}

function runSearch(query) {
  const term = query.trim().toLowerCase();
  if (!term) {
    showOnly(homeView);
    return;
  }
  const results = allMaterials().filter(item =>
    [item.title, item.chapter, item.type, item.subjectName].some(value => (value || "").toLowerCase().includes(term))
  );
  document.getElementById("resultsSummary").textContent = `${results.length} result${results.length === 1 ? "" : "s"} for “${query.trim()}”`;
  renderMaterials(results, document.getElementById("searchResults"));
  if (results.length) showOnly(searchView);
  else showOnly(emptyView);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function escapeAttribute(value) { return escapeHTML(value); }

document.getElementById("backButton").addEventListener("click", () => {
  activeSubject = null;
  showOnly(homeView);
});
document.getElementById("homeLink").addEventListener("click", event => {
  event.preventDefault();
  searchInput.value = "";
  activeSubject = null;
  showOnly(homeView);
});
document.getElementById("typeFilter").addEventListener("change", event => {
  if (!activeSubject) return;
  const type = event.target.value;
  const filtered = type === "all" ? activeSubject.materials : activeSubject.materials.filter(item => item.type === type);
  renderMaterials(filtered, document.getElementById("materialList"));
});
searchInput.addEventListener("input", event => runSearch(event.target.value));
document.getElementById("clearSearch").addEventListener("click", () => {
  searchInput.value = "";
  showOnly(homeView);
});
document.getElementById("emptyClear").addEventListener("click", () => {
  searchInput.value = "";
  showOnly(homeView);
});

renderSubjects();
showOnly(homeView);
loadDriveMaterials();
