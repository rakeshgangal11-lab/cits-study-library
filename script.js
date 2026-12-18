/* CITS STUDY PORTAL - AUTOMATIC GOOGLE DRIVE PDF LISTING */

// Public, read-only Apps Script Web App endpoint supplied by the site owner.
const DRIVE_API_URL = "https://script.google.com/macros/s/AKfycbzB0AnIXnDBF0evCI5P8NkFu4My2pMU69Rmoj9N_QRpH3CrlsnAawdOHKCVYcBqoyc7/exec";

// Subjects are discovered dynamically from the main Google Drive folder.
const subjects = [];

const homeView = document.getElementById("homeView");
const subjectView = document.getElementById("subjectView");
const searchView = document.getElementById("searchView");
const emptyView = document.getElementById("emptyView");
const pdfViewerView = document.getElementById("pdfViewerView");
const howToUse = document.querySelector(".how-to-use");
let studyLoaderTimeout = null;
function showStudyLoader(message) {
  const loader = document.getElementById("studyLoader");
  const label = document.getElementById("studyLoaderMessage");
  if (label && message) label.textContent = message;
  if (loader) loader.classList.add("is-visible");
}
function hideStudyLoader() {
  const loader = document.getElementById("studyLoader");
  if (loader) loader.classList.remove("is-visible");
  if (studyLoaderTimeout) { window.clearTimeout(studyLoaderTimeout); studyLoaderTimeout = null; }
}
let previousView = homeView;
let currentPdfMaterial = null;
let installPromptEvent = null;
let isRestoringHistory = false;
window.history.replaceState({ citsApp: true, view: "home" }, "", window.location.href);
const subjectGrid = document.getElementById("subjectGrid");
const searchInput = document.getElementById("searchInput");
let activeSubject = null;
let driveLoadError = "";
let driveLoading = true;
let driveFolders = [];
const BOOKMARK_STORAGE_KEY = "cits-study-bookmarks-v1";
// Natural alphabetical order: A-Z, case-insensitive, with numbers in human order.
const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
function compareNames(a, b) { return nameCollator.compare(String(a || ""), String(b || "")); }
let bookmarks = loadBookmarks();
function loadBookmarks() {
  try { const saved = JSON.parse(localStorage.getItem(BOOKMARK_STORAGE_KEY) || "[]"); return Array.isArray(saved) ? saved : []; } catch (_) { return []; }
}
function saveBookmarks() { try { localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(bookmarks)); } catch (_) {} }
function materialKey(material) { return material.url || `${material.subjectId || material.subjectName || ""}::${material.title}`; }
function isBookmarked(material) { return bookmarks.some(item => item.key === materialKey(material)); }
function toggleBookmark(material) {
  const key = materialKey(material);
  if (isBookmarked(material)) bookmarks = bookmarks.filter(item => item.key !== key);
  else bookmarks.unshift({ key, material: { ...material } });
  saveBookmarks(); renderBookmarks();
  document.querySelectorAll(".bookmark-button").forEach(button => {
    if (button.dataset.bookmarkKey !== key) return;
    const active = isBookmarked(material); button.classList.toggle("is-saved", active); button.textContent = active ? "★" : "☆";
    button.setAttribute("aria-label", active ? "Remove bookmark" : "Save bookmark");
  });
}
function renderBookmarks() {
  const list = bookmarks.map(item => item.material).sort((a, b) => compareNames(a.title, b.title));
  document.getElementById("bookmarkCount").textContent = String(list.length);
  const target = document.getElementById("bookmarkMaterials");
  if (!list.length) { target.innerHTML = '<div class="bookmark-empty">☆ <span>No bookmarks yet. Tap the star beside any PDF to save it here.</span></div>'; return; }
  renderMaterials(list, target);
}

function allMaterials() {
  return subjects.flatMap(subject =>
    subject.materials.map(material => ({ ...material, subjectName: subject.name, subjectId: subject.id }))
  );
}

function renderHomeSections() {
  const files = allMaterials();
  const recent = [...files].sort((a, b) => new Date(b.modifiedTime || 0) - new Date(a.modifiedTime || 0)).slice(0, 6);
  renderMaterials(recent, document.getElementById("recentMaterials"));
}

function showOnly(view) {
  [homeView, subjectView, searchView, emptyView, pdfViewerView].forEach(section => section.classList.add("hidden"));
  view.classList.remove("hidden");
  // The Hindi quick guide belongs only to the homepage.
  if (howToUse) howToUse.classList.toggle("hidden", view !== homeView);
}

function renderSubjects() {
  

subjectGrid.innerHTML = "";
  [...subjects].sort((a, b) => compareNames(a.name, b.name)).forEach(subject => {
    const card = document.createElement("button");
    card.className = "subject-card";
    card.type = "button";
    card.innerHTML = `
      <span class="subject-icon" style="background:${subject.color}">${subject.icon}</span>
      <h3>${escapeHTML(subject.name)}</h3>
      <p>${escapeHTML(subject.description)}</p>
      <span class="arrow" aria-hidden="true">↗</span>`;
    card.addEventListener("click", () => {
      const icon = card.querySelector(".subject-icon");
      icon.classList.remove("icon-pop"); void icon.offsetWidth; icon.classList.add("icon-pop");
      openSubject(subject.id);
    });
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
  renderSubjectTree(activeSubject, document.getElementById("materialList"));
  showOnly(subjectView);
  if (!isRestoringHistory) window.history.pushState({ citsApp: true, view: "subject", subjectId }, "", `#subject-${encodeURIComponent(subjectId)}`);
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
      <button class="bookmark-button ${isBookmarked(material) ? "is-saved" : ""}" type="button" data-bookmark-key="${escapeAttribute(materialKey(material))}" aria-label="${isBookmarked(material) ? "Remove bookmark" : "Save bookmark"}" title="${isBookmarked(material) ? "Remove bookmark" : "Save bookmark"}">${isBookmarked(material) ? "★" : "☆"}</button>
      ${hasLink
        ? `<button class="open-button preview-button" type="button">View PDF</button>`
        : `<span class="open-button disabled" aria-label="Link not added">Coming soon</span>`}`;
    row.querySelector(".bookmark-button").addEventListener("click", () => toggleBookmark(material));
    if (hasLink) {
      row.querySelector(".preview-button").addEventListener("click", () => openPdfViewer(material));
    }
    target.appendChild(row);
  });
}

function folderIconFor(name) {
  const value = String(name || "").toLowerCase();
  if (/information|notes|theory/.test(value)) return "📘";
  if (/job|practical|workshop/.test(value)) return "🛠️";
  if (/operation|process|procedure/.test(value)) return "⚙️";
  if (/chapter|unit|lesson/.test(value)) return "📚";
  if (/soft|communication|skill/.test(value)) return "🤝";
  return "📂";
}

function renderSubjectTree(subject, target) {
  target.innerHTML = "";
  const type = document.getElementById("typeFilter").value;
  const materials = type === "all" ? subject.materials : subject.materials.filter(item => item.type === type);
  const folders = driveFolders.filter(folder => folder.subjectId === subject.id);

  if (!materials.length && !folders.length) {
    renderMaterials([], target);
    return;
  }

  // Build a nested folder tree from the paths returned by Apps Script.
  const root = { name: subject.name, folders: new Map(), files: [] };
  const ensurePath = (path) => {
    const parts = String(path || "").split("/").map(part => part.trim()).filter(Boolean);
    // The first path segment is the subject's Drive root folder.
    const usefulParts = parts.length > 1 ? parts.slice(1) : [];
    let node = root;
    usefulParts.forEach(name => {
      if (!node.folders.has(name)) node.folders.set(name, { name, folders: new Map(), files: [] });
      node = node.folders.get(name);
    });
    return node;
  };

  folders.forEach(folder => ensurePath(folder.folderPath || folder.path || folder.name));
  materials.forEach(material => ensurePath(material.folderPath).files.push(material));

  const renderNode = (node, depth = 0) => {
    const wrapper = document.createElement("section");
    wrapper.className = "drive-folder-node";
    wrapper.style.setProperty("--folder-depth", depth);
    const heading = document.createElement("button");
    heading.type = "button";
    heading.className = "drive-folder-heading";
    // Keep every folder closed until the user chooses to open it.
    heading.setAttribute("aria-expanded", "false");
    const count = countTreeFiles(node);
    heading.innerHTML = `<span class="folder-leading">${folderIconFor(node.name)}</span><span class="folder-name">${escapeHTML(node.name)}</span><span class="folder-count">${count} PDF${count === 1 ? "" : "s"}</span><span class="folder-chevron">›</span>`;
    const content = document.createElement("div");
    content.className = "drive-folder-content";
    content.hidden = true;
    heading.addEventListener("click", () => {
      const folderIcon = heading.querySelector(".folder-leading");
      folderIcon.classList.remove("icon-pop"); void folderIcon.offsetWidth; folderIcon.classList.add("icon-pop");
      const isOpen = heading.getAttribute("aria-expanded") === "true";
      heading.setAttribute("aria-expanded", String(!isOpen));
      content.hidden = isOpen;
      heading.querySelector(".folder-chevron").textContent = isOpen ? "›" : "⌄";
    });
    wrapper.append(heading, content);
    [...node.folders.values()].sort((a, b) => compareNames(a.name, b.name)).forEach(child => content.appendChild(renderNode(child, depth + 1)));
    [...node.files].sort((a, b) => compareNames(a.title, b.title)).forEach(material => {
      const fileHolder = document.createElement("div");
      fileHolder.className = "drive-folder-file";
      renderMaterials([material], fileHolder);
      content.appendChild(fileHolder);
    });
    return wrapper;
  };

  // Show the subject's main Google Drive folder as the top-level folder.
  target.appendChild(renderNode(root, 0));
}

function countTreeFiles(node) {
  let total = node.files.length;
  node.folders.forEach(child => { total += countTreeFiles(child); });
  return total;
}

function openPdfViewer(material) {
  currentPdfMaterial = material;
  const previewUrl = material.previewUrl || (material.url ? material.url.replace(/\/view(?:\?.*)?$/, "/preview") : "");
  if (!previewUrl) return;

  previousView = subjectView.classList.contains("hidden") ? searchView : subjectView;
  document.getElementById("pdfViewerTitle").textContent = material.title || "Study material PDF";
  document.getElementById("openPdfInDrive").href = material.url || previewUrl;
  const pdfFrame = document.getElementById("pdfFrame");
  showStudyLoader("Opening your study material...");
  pdfFrame.onload = hideStudyLoader;
  studyLoaderTimeout = window.setTimeout(hideStudyLoader, 15000);
  pdfFrame.src = previewUrl;
  resetPdfFullscreen();
  showOnly(pdfViewerView);
  if (!isRestoringHistory) window.history.pushState({ citsApp: true, view: "pdf", material, previousView: previousView === searchView ? "search" : "subject", query: searchInput.value }, "", "#pdf");
  window.scrollTo({ top: 0, behavior: "instant" });
  // The PDF opens in full-screen automatically. This call is made directly
  // from the user's View PDF click so browsers can honor the full-screen request.
  enterPdfFullscreenOnOpen();
}

function resetPdfFullscreen() {
  pdfViewerView.classList.remove("pdf-fullscreen-fallback");
  const button = document.getElementById("pdfFullscreenButton");
  if (button) { button.textContent = "⛶ Full screen"; button.setAttribute("aria-pressed", "false"); }
}

function enterPdfFullscreenOnOpen() {
  const button = document.getElementById("pdfFullscreenButton");
  pdfViewerView.classList.remove("pdf-controls-visible");
  if (pdfViewerView.requestFullscreen) {
    try {
      const request = pdfViewerView.requestFullscreen();
      if (request && typeof request.catch === "function") {
        request.catch(() => {
          // iOS and some embedded browsers block element full-screen; use a
          // fixed viewport layout instead, which still fills the device screen.
          pdfViewerView.classList.add("pdf-fullscreen-fallback");
          if (button) { button.textContent = "✕ Exit full screen"; button.setAttribute("aria-pressed", "true"); }
        });
      }
    } catch (error) {
      pdfViewerView.classList.add("pdf-fullscreen-fallback");
      if (button) { button.textContent = "✕ Exit full screen"; button.setAttribute("aria-pressed", "true"); }
    }
  } else {
    pdfViewerView.classList.add("pdf-fullscreen-fallback");
    if (button) { button.textContent = "✕ Exit full screen"; button.setAttribute("aria-pressed", "true"); }
  }
}

async function togglePdfFullscreen() {
  const button = document.getElementById("pdfFullscreenButton");
  try {
    if (document.fullscreenElement === pdfViewerView) {
      await document.exitFullscreen();
      return;
    }
    if (pdfViewerView.requestFullscreen) {
      await pdfViewerView.requestFullscreen();
    } else {
      // Fallback for mobile browsers that do not support the Fullscreen API.
      pdfViewerView.classList.toggle("pdf-fullscreen-fallback");
      const active = pdfViewerView.classList.contains("pdf-fullscreen-fallback");
      button.textContent = active ? "✕ Exit full screen" : "⛶ Full screen";
      button.setAttribute("aria-pressed", String(active));
    }
  } catch (error) {
    // If native full screen is blocked, use the responsive fixed-position fallback.
    pdfViewerView.classList.add("pdf-fullscreen-fallback");
    button.textContent = "✕ Exit full screen";
    button.setAttribute("aria-pressed", "true");
  }
}

document.addEventListener("fullscreenchange", () => {
  const active = document.fullscreenElement === pdfViewerView;
  const button = document.getElementById("pdfFullscreenButton");
  if (button) {
    button.textContent = active ? "✕ Exit full screen" : "⛶ Full screen";
    button.setAttribute("aria-pressed", String(active));
  }
  pdfViewerView.classList.toggle("is-fullscreen", active || pdfViewerView.classList.contains("pdf-fullscreen-fallback"));
});

function closePdfViewer(fromHistory = false) {
  hideStudyLoader();
  if (document.fullscreenElement === pdfViewerView && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  resetPdfFullscreen();
  pdfViewerView.classList.remove("is-fullscreen", "pdf-controls-visible");
  document.getElementById("pdfFrame").src = "about:blank";
  if (!fromHistory && window.history.state && window.history.state.citsApp && window.history.state.view === "pdf") {
    window.history.back();
    return;
  }
  showOnly(previousView || homeView);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function restorePortalRoute(state) {
  isRestoringHistory = true;
  if (!state || state.view !== "pdf") {
    hideStudyLoader();
    if (document.fullscreenElement === pdfViewerView && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    resetPdfFullscreen();
    pdfViewerView.classList.remove("pdf-fullscreen-fallback", "is-fullscreen", "pdf-controls-visible");
    document.getElementById("pdfFrame").src = "about:blank";
  }
  if (!state || !state.citsApp || state.view === "home") {
    if (document.fullscreenElement === pdfViewerView && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    resetPdfFullscreen();
    document.getElementById("pdfFrame").src = "about:blank";
    activeSubject = null;
    searchInput.value = "";
    showOnly(homeView);
  } else if (state.view === "subject") {
    if (document.fullscreenElement === pdfViewerView && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    resetPdfFullscreen();
    document.getElementById("pdfFrame").src = "about:blank";
    const subject = subjects.find(item => item.id === state.subjectId);
    if (subject) {
      activeSubject = subject;
      document.getElementById("detailIcon").textContent = subject.icon;
      document.getElementById("detailIcon").style.background = subject.color;
      document.getElementById("detailTitle").textContent = subject.name;
      document.getElementById("detailDescription").textContent = subject.description;
      document.getElementById("typeFilter").value = "all";
      renderSubjectTree(subject, document.getElementById("materialList"));
      showOnly(subjectView);
    } else showOnly(homeView);
  } else if (state.view === "search") {
    searchInput.value = state.query || "";
    runSearch(searchInput.value, false);
  } else if (state.view === "pdf" && state.material) {
    previousView = state.previousView === "search" ? searchView : subjectView;
    currentPdfMaterial = state.material;
    const material = state.material;
    const previewUrl = material.previewUrl || (material.url ? material.url.replace(/\/view(?:\?.*)?$/, "/preview") : "");
    document.getElementById("pdfViewerTitle").textContent = material.title || "Study material PDF";
    document.getElementById("openPdfInDrive").href = material.url || previewUrl;
    const restoredFrame = document.getElementById("pdfFrame");
    showStudyLoader("Restoring your study material...");
    restoredFrame.onload = hideStudyLoader;
    studyLoaderTimeout = window.setTimeout(hideStudyLoader, 15000);
    restoredFrame.src = previewUrl;
    showOnly(pdfViewerView);
  }
  isRestoringHistory = false;
  window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("popstate", event => restorePortalRoute(event.state));

// Touch users can reveal the small PDF controls with a tap; desktop users can hover.
let pdfControlsTimer = null;
pdfViewerView.addEventListener("pointermove", () => {
  if (!pdfViewerView.classList.contains("is-fullscreen")) return;
  pdfViewerView.classList.add("pdf-controls-visible");
  window.clearTimeout(pdfControlsTimer);
  pdfControlsTimer = window.setTimeout(() => pdfViewerView.classList.remove("pdf-controls-visible"), 2200);
});
pdfViewerView.addEventListener("pointerdown", event => {
  if (!pdfViewerView.classList.contains("is-fullscreen")) return;
  if (event.target.closest("button, a")) return;
  pdfViewerView.classList.add("pdf-controls-visible");
  window.clearTimeout(pdfControlsTimer);
  pdfControlsTimer = window.setTimeout(() => pdfViewerView.classList.remove("pdf-controls-visible"), 3000);
});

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
    if (!response || response.success !== true || !Array.isArray(response.subjects) || !Array.isArray(response.files)) {
      finishDriveLoad(response && response.error ? response.error : "Google Drive returned an unexpected response. Update Code.gs with the dynamic-folder version and redeploy it.");
      return;
    }

    const knownDesign = {
      "trade methodology": { icon: "📘", color: "#eaf0ff", description: "Teaching methods, instructional techniques and learning resources." },
      "soft skill": { icon: "🤝", color: "#e8f7f0", description: "Communication, teamwork, professional behaviour and employability skills." },
      "trade theory": { icon: "📚", color: "#fff4e5", description: "Trade concepts, technical knowledge and Information Sheets." },
      "trade practical": { icon: "🛠️", color: "#f2eaff", description: "Practical training resources, Job Sheets and Operation Sheets." }
    };

    subjects.splice(0, subjects.length, ...response.subjects.map(item => {
      const design = knownDesign[String(item.name || "").toLowerCase()] || { icon: "📁", color: "#edf2f7", description: "Study materials and learning resources." };
      return {
        id: item.id,
        name: item.name,
        driveFolderUrl: item.driveFolderUrl || "",
        icon: design.icon,
        color: design.color,
        description: design.description,
        materials: []
      };
    }));

    driveFolders = Array.isArray(response.folders) ? response.folders : [];
    response.files.forEach(file => {
      const subject = subjects.find(item => item.id === file.subjectId);
      if (!subject) return;
      const fileName = String(file.name || "Study material.pdf");
      const title = fileName.replace(/\.pdf$/i, "");
      const chapterMatch = title.match(/chapter\s*[-_#]?\s*\d+[^.]*/i);
      subject.materials.push({
        title,
        chapter: chapterMatch ? chapterMatch[0].replace(/[_-]+/g, " ") : (String(file.folderPath || "").split("/").filter(Boolean).slice(-1)[0] || "General"),
        folderPath: file.folderPath || "",
        type: file.materialType || "Other",
        url: file.viewUrl || "",
        previewUrl: file.previewUrl || "",
        modifiedTime: file.modifiedTime || ""
      });
    });

    subjects.sort((a, b) => compareNames(a.name, b.name));
    subjects.forEach(subject => subject.materials.sort((a, b) => compareNames(a.title, b.title)));
    renderSubjects();
    renderHomeSections();
    renderBookmarks();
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
  hideStudyLoader();
  driveLoading = false;
  driveLoadError = errorMessage || "";
  if (activeSubject) {
    const type = document.getElementById("typeFilter").value;
    const list = type === "all" ? activeSubject.materials : activeSubject.materials.filter(item => item.type === type);
    renderSubjectTree(activeSubject, document.getElementById("materialList"));
  }
  if (searchInput.value.trim()) runSearch(searchInput.value);
}

function runSearch(query, addHistory = true) {
  const term = query.trim().toLowerCase();
  if (!term) {
    showOnly(homeView);
    return;
  }
  if (addHistory && !isRestoringHistory) {
    if (![searchView, emptyView].some(view => !view.classList.contains("hidden"))) {
      window.history.pushState({ citsApp: true, view: "search", query: query.trim() }, "", "#search");
    } else if (window.history.state && window.history.state.citsApp && window.history.state.view === "search") {
      window.history.replaceState({ citsApp: true, view: "search", query: query.trim() }, "", "#search");
    }
  }
  const results = allMaterials().filter(item =>
    [item.title, item.chapter, item.folderPath, item.type, item.subjectName].some(value => (value || "").toLowerCase().includes(term))
  ).sort((a, b) => compareNames(a.title, b.title) || compareNames(a.subjectName, b.subjectName));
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

document.getElementById("closePdfViewer").addEventListener("click", () => closePdfViewer());
document.getElementById("exitFullscreenButton").addEventListener("click", async () => {
  if (document.fullscreenElement === pdfViewerView && document.exitFullscreen) await document.exitFullscreen().catch(() => {});
  pdfViewerView.classList.remove("pdf-fullscreen-fallback", "is-fullscreen", "pdf-controls-visible");
  resetPdfFullscreen();
});
document.getElementById("pdfFullscreenButton").addEventListener("click", togglePdfFullscreen);
document.getElementById("backButton").addEventListener("click", () => {
  if (window.history.state && window.history.state.citsApp && window.history.state.view === "subject") window.history.back();
  else { activeSubject = null; showOnly(homeView); }
});
document.getElementById("homeLink").addEventListener("click", event => {
  event.preventDefault();
  searchInput.value = "";
  activeSubject = null;
  if (window.history.state && window.history.state.citsApp && window.history.state.view !== "home") window.history.back();
  else showOnly(homeView);
});
document.getElementById("typeFilter").addEventListener("change", event => {
  if (!activeSubject) return;
  const type = event.target.value;
  renderSubjectTree(activeSubject, document.getElementById("materialList"));
});
const searchWrap = document.getElementById("searchWrap");
const searchToggle = document.getElementById("searchToggle");

function setSearchExpanded(expanded) {
  searchWrap.classList.toggle("is-expanded", expanded);
  searchToggle.setAttribute("aria-expanded", String(expanded));
  searchToggle.setAttribute("aria-label", expanded ? "Close search" : "Open search");
  searchToggle.title = expanded ? "Close search" : "Search";
  if (expanded) {
    window.setTimeout(() => searchInput.focus(), 80);
  } else if (!searchInput.value.trim()) {
    searchInput.blur();
  }
}

searchToggle.addEventListener("click", () => {
  const expanded = searchWrap.classList.contains("is-expanded");
  setSearchExpanded(!expanded);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && searchWrap.classList.contains("is-expanded")) {
    if (searchInput.value.trim()) {
      searchInput.value = "";
      runSearch("");
    }
    setSearchExpanded(false);
  }
});

searchInput.addEventListener("input", event => runSearch(event.target.value));
document.getElementById("clearSearch").addEventListener("click", () => {
  searchInput.value = "";
  if (window.history.state && window.history.state.citsApp && window.history.state.view === "search") window.history.back();
  else showOnly(homeView);
});
document.getElementById("emptyClear").addEventListener("click", () => {
  searchInput.value = "";
  if (window.history.state && window.history.state.citsApp && window.history.state.view === "search") window.history.back();
  else showOnly(homeView);
});

const themeToggle = document.getElementById("themeToggle");
function applyTheme(theme) {
  document.body.dataset.theme = theme;
  const dark = theme === "dark";
  themeToggle.innerHTML = dark ? '☀️ <span>Light mode</span>' : '🌙 <span>Dark mode</span>';
  themeToggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
}
let savedTheme = "light";
try { savedTheme = localStorage.getItem("cits-theme") || "light"; } catch (_) {}
if (savedTheme !== "light" && savedTheme !== "dark") savedTheme = "light";
applyTheme(savedTheme);
themeToggle.addEventListener("click", () => {
  const next = document.body.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("cits-theme", next); } catch (_) {}
});

// Progressive Web App installation (Chrome/Edge/Android; iOS uses Share > Add to Home Screen).
const installAppButton = document.getElementById("installAppButton");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPromptEvent = event;
  installAppButton.hidden = false;
});
window.addEventListener("appinstalled", () => {
  installPromptEvent = null;
  installAppButton.hidden = true;
});
installAppButton.addEventListener("click", async () => {
  if (installPromptEvent) {
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    installPromptEvent = null;
    installAppButton.hidden = true;
  } else {
    alert("To install CITS Learning Hub:\n\nAndroid / Chrome: Open the browser menu (⋮) and choose ‘Install app’ or ‘Add to Home screen’.\n\niPhone / iPad: Tap Share in Safari, then choose ‘Add to Home Screen’.\n\nIf the option is missing, open the website in Chrome or Safari over HTTPS.");
  }
});
if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) installAppButton.hidden = true;
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(error => console.warn("PWA service worker registration failed:", error)));
}


subjectGrid.innerHTML = '<div class="empty-state"><div class="empty-icon">📂</div><h2>Loading subjects</h2><p>Discovering folders in Google Drive...</p></div>';
showOnly(homeView);
renderBookmarks();
showStudyLoader("Connecting to Google Drive and loading your study materials...");
loadDriveMaterials();
