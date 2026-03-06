const SUBJECTS = ["All", "Electronics", "Microcontroller", "Power Supply", "SCADA", "Math", "Python"];

const els = {
  search: document.getElementById("search"),
  newNoteBtn: document.getElementById("newNoteBtn"),
  notesList: document.getElementById("notesList"),
  noteTitle: document.getElementById("noteTitle"),
  noteMeta: document.getElementById("noteMeta"),
  titleInput: document.getElementById("titleInput"),
  bodyInput: document.getElementById("bodyInput"),
  deleteBtn: document.getElementById("deleteBtn"),

  subjectSelect: document.getElementById("subjectSelect"),
  checkInput: document.getElementById("checkInput"),
  addCheckBtn: document.getElementById("addCheckBtn"),
  checkList: document.getElementById("checkList"),
};

let state = {
  activeNoteId: null,
  activeSubject: "All",
  notes: loadNotes(),
};

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function nowStr() {
  return new Date().toLocaleString();
}

function loadNotes() {
  try {
    return JSON.parse(localStorage.getItem("notes_v1")) || [];
  } catch {
    return [];
  }
}

function saveNotes() {
  localStorage.setItem("notes_v1", JSON.stringify(state.notes));
}

function setActiveNote(id) {
  state.activeNoteId = id;
  const n = state.notes.find(x => x.id === id);
  if (!n) return;

  els.noteTitle.textContent = n.title || "Untitled";
  els.noteMeta.textContent = `Subject: ${n.subject || "—"} • Updated: ${n.updatedAt || "—"}`;
  els.titleInput.value = n.title || "";
  els.bodyInput.value = n.body || "";

  renderChecklist(n);
  renderList();
}

function createNote() {
  const n = {
    id: uid(),
    title: "New Note",
    body: "",
    subject: state.activeSubject === "All" ? "Electronics" : state.activeSubject,
    updatedAt: nowStr(),
    checklist: []
  };
  state.notes.unshift(n);
  saveNotes();
  setActiveNote(n.id);
}

function deleteActiveNote() {
  if (!state.activeNoteId) return;
  state.notes = state.notes.filter(n => n.id !== state.activeNoteId);
  state.activeNoteId = null;
  saveNotes();

  els.noteTitle.textContent = "Select a note";
  els.noteMeta.textContent = "";
  els.titleInput.value = "";
  els.bodyInput.value = "";
  els.checkList.innerHTML = "";
  renderList();
}

function updateActiveNote(fields) {
  const n = state.notes.find(x => x.id === state.activeNoteId);
  if (!n) return;

  Object.assign(n, fields, { updatedAt: nowStr() });
  saveNotes();

  els.noteTitle.textContent = n.title || "Untitled";
  els.noteMeta.textContent = `Subject: ${n.subject || "—"} • Updated: ${n.updatedAt || "—"}`;
  renderList(true);
}

function filteredNotes() {
  const q = (els.search?.value || "").toLowerCase().trim();
  return state.notes.filter(n => {
    const matchSubject = state.activeSubject === "All" ? true : (n.subject === state.activeSubject);
    const matchSearch =
      !q ||
      (n.title || "").toLowerCase().includes(q) ||
      (n.body || "").toLowerCase().includes(q);
    return matchSubject && matchSearch;
  });
}

function renderList(keepSelection = false) {
  const items = filteredNotes();
  els.notesList.innerHTML = "";

  items.forEach(n => {
    const div = document.createElement("div");
    div.className = "noteItem" + (n.id === state.activeNoteId ? " active" : "");
    div.innerHTML = `
      <div style="font-weight:800">${escapeHtml(n.title || "Untitled")}</div>
      <div style="opacity:.75;font-size:12px;margin-top:6px">${escapeHtml(n.subject || "—")} • ${escapeHtml(n.updatedAt || "")}</div>
    `;
    div.addEventListener("click", () => setActiveNote(n.id));
    els.notesList.appendChild(div);
  });

  if (!keepSelection && !state.activeNoteId && items[0]) setActiveNote(items[0].id);
}

function fillSubjects() {
  els.subjectSelect.innerHTML = "";
  SUBJECTS.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    els.subjectSelect.appendChild(opt);
  });
  els.subjectSelect.value = state.activeSubject;
}

function setSubject(subject) {
  state.activeSubject = subject;
  renderList();
}

function renderChecklist(note) {
  els.checkList.innerHTML = "";
  const list = note.checklist || [];

  list.forEach(item => {
    const row = document.createElement("div");
    row.className = "checkItem";

    const left = document.createElement("div");
    left.className = "checkLeft";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !!item.done;
    cb.addEventListener("change", () => {
      item.done = cb.checked;
      saveNotes();
      renderChecklist(note);
    });

    const txt = document.createElement("div");
    txt.className = "checkText" + (item.done ? " done" : "");
    txt.textContent = item.text;

    left.appendChild(cb);
    left.appendChild(txt);

    const del = document.createElement("button");
    del.className = "xBtn";
    del.textContent = "X";
    del.addEventListener("click", () => {
      note.checklist = note.checklist.filter(x => x.id !== item.id);
      saveNotes();
      renderChecklist(note);
    });

    row.appendChild(left);
    row.appendChild(del);
    els.checkList.appendChild(row);
  });
}

function addChecklistItem() {
  const n = state.notes.find(x => x.id === state.activeNoteId);
  if (!n) return;

  const text = (els.checkInput.value || "").trim();
  if (!text) return;

  n.checklist = n.checklist || [];
  n.checklist.unshift({ id: uid(), text, done: false });
  els.checkInput.value = "";
  saveNotes();
  renderChecklist(n);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* ===== Events ===== */
els.newNoteBtn?.addEventListener("click", createNote);
els.deleteBtn?.addEventListener("click", deleteActiveNote);
els.search?.addEventListener("input", () => renderList(true));

els.titleInput?.addEventListener("input", () => {
  if (!state.activeNoteId) return;
  updateActiveNote({ title: els.titleInput.value });
});

els.bodyInput?.addEventListener("input", () => {
  if (!state.activeNoteId) return;
  updateActiveNote({ body: els.bodyInput.value });
});

els.subjectSelect?.addEventListener("change", () => {
  setSubject(els.subjectSelect.value);
});

els.addCheckBtn?.addEventListener("click", addChecklistItem);
els.checkInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addChecklistItem();
});

/* ===== Init ===== */
fillSubjects();
renderList();

if (state.notes.length === 0) createNote();

