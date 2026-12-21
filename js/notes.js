// ============= NOTES CARD (GOOGLE SHEETS SYNCED) =============
(function (root) {
  'use strict';

  var NOTES_CACHE_KEY = 'studyFlowNotesCache';
  var NOTES_ACTIVE_KEY = 'studyFlowNotesActiveId';
  var NOTES_PENDING_OPS_KEY = 'studyFlowNotesPendingOps';

  var notesState = {
    notes: [],
    activeId: null,
    search: '',
    dirty: false,
    saving: false,
    syncStatus: '',
    syncTone: 'muted',
    needsGasUpdate: false,
    deleteConfirmId: null,
    deleteConfirmTimer: null,
    autoSaveTimer: null
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function readCachedNotes() {
    if (typeof root.safeGetJsonStorage === 'function') {
      return root.safeGetJsonStorage(NOTES_CACHE_KEY, [], Array.isArray);
    }
    try {
      var raw = root.localStorage ? root.localStorage.getItem(NOTES_CACHE_KEY) : null;
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeCachedNotes(list) {
    var data = JSON.stringify(Array.isArray(list) ? list : []);
    if (typeof root.safeStorageSet === 'function') {
      root.safeStorageSet(NOTES_CACHE_KEY, data);
    } else {
      try { if (root.localStorage) root.localStorage.setItem(NOTES_CACHE_KEY, data); } catch (e) {}
    }
  }

  function readPendingOps() {
    if (typeof root.safeGetJsonStorage === 'function') {
      return root.safeGetJsonStorage(NOTES_PENDING_OPS_KEY, [], Array.isArray);
    }
    try {
      var raw = root.localStorage ? root.localStorage.getItem(NOTES_PENDING_OPS_KEY) : null;
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writePendingOps(ops) {
    var data = JSON.stringify(Array.isArray(ops) ? ops : []);
    if (typeof root.safeStorageSet === 'function') {
      root.safeStorageSet(NOTES_PENDING_OPS_KEY, data);
    } else {
      try { if (root.localStorage) root.localStorage.setItem(NOTES_PENDING_OPS_KEY, data); } catch (e) {}
    }
  }

  function queuePendingOp(op) {
    var ops = readPendingOps().filter(function (item) {
      return item && item.id !== op.id;
    });
    ops.push(op);
    writePendingOps(ops);
  }

  function clearPendingOp(noteId) {
    var ops = readPendingOps().filter(function (item) {
      return item && item.id !== noteId;
    });
    writePendingOps(ops);
  }

  function sortNotes(list) {
    return list.slice().sort(function (a, b) {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
  }

  function normalizeNote(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var id = String(raw.id || '').trim();
    if (!id) return null;
    var nowIso = new Date().toISOString();
    return {
      id: id,
      title: String(raw.title || ''),
      content: String(raw.content || ''),
      pinned: raw.pinned === true || String(raw.pinned).toLowerCase() === 'true',
      updatedAt: String(raw.updatedAt || nowIso),
      createdAt: String(raw.createdAt || raw.updatedAt || nowIso)
    };
  }

  function formatRelativeStamp(isoStr) {
    if (!isoStr) return '';
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var sameDay = d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function setStatus(text, tone) {
    notesState.syncStatus = text || '';
    notesState.syncTone = tone || 'muted';
    var statusEl = document.getElementById('notesSyncStatus');
    if (statusEl) {
      statusEl.textContent = notesState.syncStatus;
      statusEl.className = 'notes-sync-status is-' + notesState.syncTone;
    }
  }

  function getActiveNote() {
    if (!notesState.activeId) return null;
    return notesState.notes.find(function (n) { return n.id === notesState.activeId; }) || null;
  }

  function persistActiveId(id) {
    notesState.activeId = id || null;
    if (typeof root.safeStorageSet === 'function') {
      root.safeStorageSet(NOTES_ACTIVE_KEY, id || '');
    } else {
      try { if (root.localStorage) root.localStorage.setItem(NOTES_ACTIVE_KEY, id || ''); } catch (e) {}
    }
  }

  function getPostTargetUrl() {
    if (typeof root.getEffectiveWebAppUrl === 'function') {
      return root.getEffectiveWebAppUrl();
    }
    return root.WEB_APP_URL || '/api/data';
  }

  async function postNoteAction(payload) {
    var targetUrl = getPostTargetUrl();
    var res = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error('HTTP ' + res.status);
    }
    var text = await res.text();
    try {
      var parsed = JSON.parse(text);
      if (parsed && parsed.ok === true) return parsed;
      if (parsed && parsed.ok === false) throw new Error(parsed.error || 'Sheet save failed');
      // If deployed GAS doesn't recognize saveNote/deleteNote, it tries to log a session and returns "Success"
      throw new Error('GAS_UPDATE_REQUIRED');
    } catch (e) {
      if (e && e.message === 'GAS_UPDATE_REQUIRED') throw e;
      if (/Success/i.test(text)) {
        throw new Error('GAS_UPDATE_REQUIRED');
      }
      throw new Error(text || 'Invalid response');
    }
  }

  function renderNotesList() {
    var listEl = document.getElementById('notesList');
    if (!listEl) return;

    var q = notesState.search.trim().toLowerCase();
    var filtered = notesState.notes.filter(function (n) {
      if (!q) return true;
      return n.title.toLowerCase().indexOf(q) !== -1 || n.content.toLowerCase().indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="notes-empty-list">' +
        (notesState.notes.length === 0
          ? 'No notes yet. Click <strong>+ New</strong> to write one.'
          : 'No matching notes.') +
        '</div>';
      return;
    }

    listEl.innerHTML = filtered.map(function (n) {
      var isActive = n.id === notesState.activeId;
      var titleText = n.title.trim() || 'Untitled Note';
      var snippet = n.content.replace(/\s+/g, ' ').trim();
      if (snippet.length > 52) snippet = snippet.slice(0, 52) + '…';
      var stamp = formatRelativeStamp(n.updatedAt);
      return (
        '<button type="button" class="notes-list-item' + (isActive ? ' is-active' : '') + (n.pinned ? ' is-pinned' : '') + '" data-note-id="' + escapeHtml(n.id) + '">' +
          '<div class="notes-item-top">' +
            '<span class="notes-item-title">' + (n.pinned ? '<span class="notes-pin-dot" title="Pinned">&#9733;</span> ' : '') + escapeHtml(titleText) + '</span>' +
            '<span class="notes-item-date">' + escapeHtml(stamp) + '</span>' +
          '</div>' +
          (snippet ? '<div class="notes-item-snippet">' + escapeHtml(snippet) + '</div>' : '') +
        '</button>'
      );
    }).join('');
  }

  function renderEditor() {
    var titleInput = document.getElementById('noteTitleInput');
    var contentInput = document.getElementById('noteContentInput');
    var pinBtn = document.getElementById('notePinBtn');
    var deleteBtn = document.getElementById('noteDeleteBtn');
    var saveBtn = document.getElementById('noteSaveBtn');
    var gasBanner = document.getElementById('notesGasNotice');

    if (gasBanner) {
      gasBanner.style.display = notesState.needsGasUpdate ? 'flex' : 'none';
    }

    var active = getActiveNote();
    if (!active) {
      if (titleInput) { titleInput.value = ''; titleInput.disabled = true; }
      if (contentInput) { contentInput.value = ''; contentInput.disabled = true; }
      if (pinBtn) { pinBtn.disabled = true; pinBtn.classList.remove('is-pinned'); }
      if (deleteBtn) { deleteBtn.disabled = true; deleteBtn.textContent = 'Delete'; deleteBtn.classList.remove('is-confirming'); }
      if (saveBtn) { saveBtn.disabled = true; }
      return;
    }

    if (titleInput) {
      titleInput.disabled = false;
      if (titleInput.value !== active.title) titleInput.value = active.title;
    }
    if (contentInput) {
      contentInput.disabled = false;
      if (contentInput.value !== active.content) contentInput.value = active.content;
    }
    if (pinBtn) {
      pinBtn.disabled = false;
      pinBtn.classList.toggle('is-pinned', Boolean(active.pinned));
      pinBtn.title = active.pinned ? 'Unpin note' : 'Pin note';
    }
    if (deleteBtn) {
      deleteBtn.disabled = false;
      var confirming = notesState.deleteConfirmId === active.id;
      deleteBtn.classList.toggle('is-confirming', confirming);
      deleteBtn.textContent = confirming ? 'Confirm?' : 'Delete';
    }
    if (saveBtn) {
      saveBtn.disabled = false;
    }
  }

  function renderAll() {
    renderNotesList();
    renderEditor();
    setStatus(notesState.syncStatus, notesState.syncTone);
  }

  function selectNote(id) {
    if (notesState.dirty && notesState.activeId && notesState.activeId !== id) {
      saveCurrentNoteNow(true);
    }
    clearDeleteConfirm();
    persistActiveId(id);
    notesState.dirty = false;
    renderAll();
  }

  function createNewNote() {
    if (notesState.dirty && notesState.activeId) {
      saveCurrentNoteNow(true);
    }
    clearDeleteConfirm();
    var nowIso = new Date().toISOString();
    var newNote = {
      id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: '',
      content: '',
      pinned: false,
      updatedAt: nowIso,
      createdAt: nowIso
    };
    notesState.notes = sortNotes([newNote].concat(notesState.notes));
    persistActiveId(newNote.id);
    notesState.dirty = false;
    writeCachedNotes(notesState.notes);
    renderAll();
    setStatus('New note (unsaved)', 'muted');
    var titleInput = document.getElementById('noteTitleInput');
    if (titleInput) titleInput.focus();
  }

  function applyEditorToState() {
    var active = getActiveNote();
    if (!active) return null;
    var titleInput = document.getElementById('noteTitleInput');
    var contentInput = document.getElementById('noteContentInput');
    if (titleInput) active.title = titleInput.value;
    if (contentInput) active.content = contentInput.value;
    active.updatedAt = new Date().toISOString();
    notesState.notes = sortNotes(notesState.notes);
    writeCachedNotes(notesState.notes);
    renderNotesList();
    return active;
  }

  async function syncNoteToSheet(note) {
    if (!note) return;
    notesState.saving = true;
    setStatus('Saving to Sheet…', 'muted');
    try {
      await postNoteAction({
        action: 'saveNote',
        id: note.id,
        title: note.title,
        content: note.content,
        pinned: Boolean(note.pinned),
        updatedAt: note.updatedAt,
        createdAt: note.createdAt
      });
      clearPendingOp(note.id);
      notesState.needsGasUpdate = false;
      notesState.dirty = false;
      if (typeof root.invalidateBackendFetchCache === 'function') {
        root.invalidateBackendFetchCache('action=getNotes');
      }
      setStatus('Saved to Sheet', 'success');
      renderEditor();
    } catch (err) {
      queuePendingOp({
        type: 'save',
        id: note.id,
        note: Object.assign({}, note)
      });
      if (err && err.message === 'GAS_UPDATE_REQUIRED') {
        notesState.needsGasUpdate = true;
        setStatus('Saved locally (update Apps Script)', 'warning');
      } else {
        setStatus('Saved locally (offline)', 'warning');
      }
      renderEditor();
    } finally {
      notesState.saving = false;
    }
  }

  function saveCurrentNoteNow(skipEditorRead) {
    if (notesState.autoSaveTimer) {
      clearTimeout(notesState.autoSaveTimer);
      notesState.autoSaveTimer = null;
    }
    var note = skipEditorRead ? getActiveNote() : applyEditorToState();
    if (!note) return;
    syncNoteToSheet(note);
  }

  function scheduleAutoSave() {
    notesState.dirty = true;
    applyEditorToState();
    setStatus('Editing…', 'muted');
    if (notesState.autoSaveTimer) {
      clearTimeout(notesState.autoSaveTimer);
    }
    notesState.autoSaveTimer = setTimeout(function () {
      notesState.autoSaveTimer = null;
      saveCurrentNoteNow(false);
    }, 900);
  }

  function togglePinActiveNote() {
    var active = getActiveNote();
    if (!active) return;
    active.pinned = !active.pinned;
    active.updatedAt = new Date().toISOString();
    notesState.notes = sortNotes(notesState.notes);
    writeCachedNotes(notesState.notes);
    renderAll();
    syncNoteToSheet(active);
  }

  function clearDeleteConfirm() {
    if (notesState.deleteConfirmTimer) {
      clearTimeout(notesState.deleteConfirmTimer);
      notesState.deleteConfirmTimer = null;
    }
    notesState.deleteConfirmId = null;
  }

  async function deleteActiveNote() {
    var active = getActiveNote();
    if (!active) return;

    if (notesState.deleteConfirmId !== active.id) {
      clearDeleteConfirm();
      notesState.deleteConfirmId = active.id;
      renderEditor();
      notesState.deleteConfirmTimer = setTimeout(function () {
        notesState.deleteConfirmId = null;
        renderEditor();
      }, 3000);
      return;
    }

    clearDeleteConfirm();
    if (notesState.autoSaveTimer) {
      clearTimeout(notesState.autoSaveTimer);
      notesState.autoSaveTimer = null;
    }

    var deletedId = active.id;
    notesState.notes = notesState.notes.filter(function (n) { return n.id !== deletedId; });
    persistActiveId(notesState.notes.length > 0 ? notesState.notes[0].id : null);
    notesState.dirty = false;
    writeCachedNotes(notesState.notes);
    renderAll();
    setStatus('Deleting…', 'muted');

    try {
      await postNoteAction({ action: 'deleteNote', id: deletedId });
      clearPendingOp(deletedId);
      notesState.needsGasUpdate = false;
      if (typeof root.invalidateBackendFetchCache === 'function') {
        root.invalidateBackendFetchCache('action=getNotes');
      }
      setStatus('Deleted from Sheet', 'success');
      renderEditor();
    } catch (err) {
      queuePendingOp({ type: 'delete', id: deletedId });
      if (err && err.message === 'GAS_UPDATE_REQUIRED') {
        notesState.needsGasUpdate = true;
        setStatus('Deleted locally (update Apps Script)', 'warning');
      } else {
        setStatus('Deleted locally (offline)', 'warning');
      }
      renderEditor();
    }
  }

  async function flushPendingNoteOps() {
    var ops = readPendingOps();
    if (!ops.length) return true;
    var remaining = [];
    for (var i = 0; i < ops.length; i++) {
      var op = ops[i];
      if (!op || !op.id) continue;
      try {
        if (op.type === 'delete') {
          await postNoteAction({ action: 'deleteNote', id: op.id });
        } else if (op.type === 'save' && op.note) {
          await postNoteAction({
            action: 'saveNote',
            id: op.note.id,
            title: op.note.title,
            content: op.note.content,
            pinned: Boolean(op.note.pinned),
            updatedAt: op.note.updatedAt,
            createdAt: op.note.createdAt
          });
        }
        notesState.needsGasUpdate = false;
      } catch (err) {
        if (err && err.message === 'GAS_UPDATE_REQUIRED') {
          notesState.needsGasUpdate = true;
        }
        remaining.push(op);
      }
    }
    writePendingOps(remaining);
    return remaining.length === 0;
  }

  async function loadNotesFromSheet(forceRefresh) {
    if (forceRefresh && typeof root.invalidateBackendFetchCache === 'function') {
      root.invalidateBackendFetchCache('action=getNotes');
    }

    setStatus('Syncing…', 'muted');
    await flushPendingNoteOps();

    try {
      var fetcher = typeof root.fetchBackendJson === 'function'
        ? root.fetchBackendJson('action=getNotes&_t=' + Date.now())
        : fetch(getPostTargetUrl() + '?action=getNotes&_t=' + Date.now()).then(function (r) { return r.json(); });
      var data = await fetcher;

      // Older GAS deployments without action=getNotes return the Logs 2D array ([['Date', ...]])
      if (!Array.isArray(data) || (data.length > 0 && Array.isArray(data[0]))) {
        notesState.needsGasUpdate = true;
        setStatus('Local only (update Apps Script)', 'warning');
        renderEditor();
        return;
      }

      notesState.needsGasUpdate = false;
      var remoteNotes = data.map(normalizeNote).filter(Boolean);

      // Re-apply any unsynced local edits on top so local work isn't lost
      var pendingOps = readPendingOps();
      var deletedIds = new Set();
      var pendingMap = new Map();
      pendingOps.forEach(function (op) {
        if (!op || !op.id) return;
        if (op.type === 'delete') deletedIds.add(op.id);
        else if (op.type === 'save' && op.note) pendingMap.set(op.id, normalizeNote(op.note));
      });

      var mergedMap = new Map();
      remoteNotes.forEach(function (n) {
        if (!deletedIds.has(n.id)) mergedMap.set(n.id, n);
      });
      pendingMap.forEach(function (n, id) {
        if (n) mergedMap.set(id, n);
      });

      notesState.notes = sortNotes(Array.from(mergedMap.values()));
      writeCachedNotes(notesState.notes);

      if (!notesState.activeId || !mergedMap.has(notesState.activeId)) {
        persistActiveId(notesState.notes.length > 0 ? notesState.notes[0].id : null);
      }

      setStatus('Synced with Sheet', 'success');
      renderAll();
    } catch (err) {
      setStatus('Offline (cached)', 'warning');
      renderAll();
    }
  }

  function bindNotesEvents() {
    var card = document.getElementById('card-notes');
    if (!card || card.dataset.notesBound === '1') return;
    card.dataset.notesBound = '1';

    // Prevent card drag-and-drop from hijacking text selection inside inputs/buttons
    card.addEventListener('dragstart', function (e) {
      if (e.target && e.target.closest && e.target.closest('input, textarea, button, .notes-list')) {
        e.preventDefault();
      }
    });

    var listEl = document.getElementById('notesList');
    if (listEl) {
      listEl.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.notes-list-item') : null;
        if (!btn) return;
        var id = btn.getAttribute('data-note-id');
        if (id) selectNote(id);
      });
    }

    var searchInput = document.getElementById('notesSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        notesState.search = searchInput.value || '';
        renderNotesList();
      });
    }

    var titleInput = document.getElementById('noteTitleInput');
    if (titleInput) {
      titleInput.addEventListener('input', scheduleAutoSave);
    }

    var contentInput = document.getElementById('noteContentInput');
    if (contentInput) {
      contentInput.addEventListener('input', scheduleAutoSave);
    }
  }

  function initNotesCard() {
    var cached = readCachedNotes().map(normalizeNote).filter(Boolean);
    notesState.notes = sortNotes(cached);

    var savedActive = '';
    if (typeof root.safeStorageGet === 'function') {
      savedActive = root.safeStorageGet(NOTES_ACTIVE_KEY, '');
    } else {
      try { savedActive = (root.localStorage && root.localStorage.getItem(NOTES_ACTIVE_KEY)) || ''; } catch (e) {}
    }

    if (savedActive && notesState.notes.some(function (n) { return n.id === savedActive; })) {
      notesState.activeId = savedActive;
    } else if (notesState.notes.length > 0) {
      notesState.activeId = notesState.notes[0].id;
    }

    bindNotesEvents();
    renderAll();
    loadNotesFromSheet(false);
  }

  root.createNewNote = createNewNote;
  root.saveCurrentNoteNow = function () { saveCurrentNoteNow(false); };
  root.togglePinActiveNote = togglePinActiveNote;
  root.deleteActiveNote = deleteActiveNote;
  root.loadNotesFromSheet = loadNotesFromSheet;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNotesCard);
  } else {
    initNotesCard();
  }
})(typeof window !== 'undefined' ? window : globalThis);
