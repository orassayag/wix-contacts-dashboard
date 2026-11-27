import { IDENTITY_MESSAGE, hasIdentity, validateContactFields } from './validate.js';

const FIELD_NAMES = /** @type {const} */ (['firstName', 'lastName', 'email', 'phone']);
const SEARCH_DEBOUNCE_MS = 250;
const SERVER_DOWN_MESSAGE = "The dashboard server isn't answering — is it still running?";

/**
 * @typedef {{ id: string, revision: string, firstName: string, lastName: string, email: string, phone: string, isMember: boolean }} Contact
 * @typedef {{ firstName?: string, lastName?: string, email?: string, phone?: string }} ContactFields
 */

/** @param {string} id */
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

const elements = {
  modeBadge: byId('mode-badge'),
  errorBanner: byId('error-banner'),
  errorMessage: byId('error-message'),
  reloadContact: /** @type {HTMLButtonElement} */ (byId('reload-contact')),
  status: byId('status'),
  search: /** @type {HTMLInputElement} */ (byId('search')),
  addContact: /** @type {HTMLButtonElement} */ (byId('add-contact')),
  editor: byId('editor'),
  editorTitle: byId('editor-title'),
  form: /** @type {HTMLFormElement} */ (byId('contact-form')),
  saveContact: /** @type {HTMLButtonElement} */ (byId('save-contact')),
  cancelEdit: /** @type {HTMLButtonElement} */ (byId('cancel-edit')),
  rows: byId('contact-rows'),
  emptyState: byId('empty-state'),
  prevPage: /** @type {HTMLButtonElement} */ (byId('prev-page')),
  nextPage: /** @type {HTMLButtonElement} */ (byId('next-page')),
  deleteDialog: /** @type {HTMLDialogElement} */ (byId('delete-dialog')),
  deleteQuestion: byId('delete-question'),
  confirmDelete: /** @type {HTMLButtonElement} */ (byId('confirm-delete')),
  closeDelete: /** @type {HTMLButtonElement} */ (byId('close-delete')),
};

const state = {
  /** @type {Contact[]} */
  items: [],
  /** @type {string | null} */
  nextCursor: null,
  /** @type {string | null} */
  prevCursor: null,
  listRequestNumber: 0,
  /** @type {{ id: string | null, original: Contact | null }} */
  editing: { id: null, original: null },
  /** @type {Contact | null} */
  pendingDelete: null,
  isBusy: false,
};

class ApiError extends Error {
  /**
   * @param {string} message
   * @param {{ status: number, action?: string, fieldErrors?: Record<string, string> }} context
   */
  constructor(message, context) {
    super(message);
    this.status = context.status;
    this.action = context.action;
    this.fieldErrors = context.fieldErrors;
  }
}

/**
 * @param {string} method
 * @param {string} path
 * @param {unknown} [body]
 */
async function callApi(method, path, body) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(SERVER_DOWN_MESSAGE, { status: 0 });
  }
  if (response.status === 204) {
    return null;
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(payload.message || `Request failed (${response.status})`, {
      status: response.status,
      action: payload.action,
      fieldErrors: payload.fieldErrors,
    });
  }
  return payload;
}

/** @param {Contact} contact */
function displayName(contact) {
  return `${contact.firstName} ${contact.lastName}`.trim() || contact.email || contact.phone || '(no name)';
}

/** @param {string} message */
function showStatus(message) {
  elements.status.textContent = message;
}

/**
 * @param {string} message
 * @param {{ canReload?: boolean }} [options]
 */
function showError(message, { canReload = false } = {}) {
  elements.errorMessage.textContent = message;
  elements.reloadContact.hidden = !canReload;
  elements.errorBanner.hidden = false;
  showStatus('');
}

function clearError() {
  elements.errorBanner.hidden = true;
  elements.errorMessage.textContent = '';
  elements.reloadContact.hidden = true;
}

/** @param {boolean} isBusy */
function setBusy(isBusy) {
  state.isBusy = isBusy;
  elements.saveContact.disabled = isBusy;
  elements.confirmDelete.disabled = isBusy;
  elements.addContact.disabled = isBusy;
  elements.reloadContact.disabled = isBusy;
  for (const button of elements.rows.querySelectorAll('button')) {
    /** @type {HTMLButtonElement} */ (button).disabled = isBusy;
  }
  updatePager();
}

function updatePager() {
  elements.prevPage.disabled = state.isBusy || !state.prevCursor;
  elements.nextPage.disabled = state.isBusy || !state.nextCursor;
}

/**
 * @param {string} text
 * @param {string} [className]
 */
function createCell(text, className) {
  const cell = document.createElement('td');
  cell.textContent = text;
  if (className) {
    cell.className = className;
  }
  return cell;
}

/** @param {Contact} contact */
function createRow(contact) {
  const row = document.createElement('tr');
  row.dataset.contactId = contact.id;

  const nameCell = createCell(displayName(contact), 'name');
  if (contact.isMember) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = 'Member';
    nameCell.append(' ', tag);
  }
  row.append(nameCell, createCell(contact.email), createCell(contact.phone));

  const actionsCell = document.createElement('td');
  actionsCell.className = 'row-actions';
  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.textContent = 'Edit';
  editButton.addEventListener('click', () => openEditor(contact.id));
  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'danger-link';
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', () => askToDelete(contact.id));
  actionsCell.append(editButton, deleteButton);
  row.append(actionsCell);
  return row;
}

function renderRows() {
  elements.rows.replaceChildren(...state.items.map(createRow));
  elements.emptyState.hidden = state.items.length > 0;
  setBusy(state.isBusy);
}

/** @param {string | null} cursor */
async function loadPage(cursor) {
  const requestNumber = ++state.listRequestNumber;
  const params = new URLSearchParams();
  const search = elements.search.value.trim();
  if (cursor) {
    params.set('cursor', cursor);
  } else if (search) {
    params.set('search', search);
  }
  showStatus('Loading…');
  try {
    const page = await callApi('GET', `/api/contacts?${params}`);
    if (requestNumber !== state.listRequestNumber) {
      return;
    }
    state.items = page.items;
    state.nextCursor = page.nextCursor;
    state.prevCursor = page.prevCursor;
    renderRows();
    showStatus('');
  } catch (error) {
    if (requestNumber === state.listRequestNumber) {
      showError(/** @type {Error} */ (error).message);
    }
  }
}

/** @param {string} id */
function findContact(id) {
  return state.items.find((contact) => contact.id === id) ?? null;
}

/** @param {Contact} updated */
function replaceContact(updated) {
  state.items = state.items.map((contact) => (contact.id === updated.id ? updated : contact));
  renderRows();
}

function formInput(/** @type {string} */ name) {
  return /** @type {HTMLInputElement} */ (elements.form.elements.namedItem(name));
}

/** @returns {Required<ContactFields>} */
function readForm() {
  return {
    firstName: formInput('firstName').value.trim(),
    lastName: formInput('lastName').value.trim(),
    email: formInput('email').value.trim(),
    phone: formInput('phone').value.trim(),
  };
}

/** @param {Record<string, string>} [fieldErrors] */
function showFieldErrors(fieldErrors = {}) {
  for (const slot of elements.form.querySelectorAll('[data-error-for]')) {
    const name = /** @type {HTMLElement} */ (slot).dataset.errorFor ?? '';
    slot.textContent = fieldErrors[name] ?? '';
  }
}

/** @param {string | null} id */
function openEditor(id) {
  clearError();
  showFieldErrors();
  const contact = id ? findContact(id) : null;
  state.editing = { id, original: contact ? { ...contact } : null };
  elements.editorTitle.textContent = contact ? `Edit ${displayName(contact)}` : 'Add contact';
  for (const name of FIELD_NAMES) {
    formInput(name).value = contact ? contact[name] : '';
  }
  const emailInput = formInput('email');
  const emailNote = /** @type {HTMLElement} */ (elements.form.querySelector('[data-note-for="email"]'));
  emailInput.disabled = Boolean(contact?.isMember);
  emailNote.textContent = contact?.isMember ? 'Change this in Members' : '';
  elements.editor.hidden = false;
  formInput('firstName').focus();
}

function closeEditor() {
  state.editing = { id: null, original: null };
  elements.editor.hidden = true;
  showFieldErrors();
}

/**
 * Sends only what changed, but both names together whenever either changed.
 * @param {Contact} original
 * @param {Required<ContactFields>} current
 * @returns {ContactFields}
 */
function collectChanges(original, current) {
  /** @type {ContactFields} */
  const changes = {};
  if (current.firstName !== original.firstName || current.lastName !== original.lastName) {
    changes.firstName = current.firstName;
    changes.lastName = current.lastName;
  }
  if (!original.isMember && current.email !== original.email) {
    changes.email = current.email;
  }
  if (current.phone !== original.phone) {
    changes.phone = current.phone;
  }
  return changes;
}

/** @param {SubmitEvent} event */
async function saveContact(event) {
  event.preventDefault();
  if (state.isBusy) {
    return;
  }
  clearError();
  const current = readForm();
  const original = state.editing.original;
  const fields = original ? collectChanges(original, current) : current;

  const fieldErrors = validateContactFields(fields);
  if (!hasIdentity(current)) {
    showFieldErrors({ form: IDENTITY_MESSAGE });
    return;
  }
  if (Object.keys(fieldErrors).length > 0) {
    showFieldErrors(fieldErrors);
    return;
  }
  showFieldErrors();
  if (original && Object.keys(fields).length === 0) {
    showStatus('No changes to save');
    closeEditor();
    return;
  }

  setBusy(true);
  showStatus('Saving…');
  try {
    if (original) {
      const updated = await callApi('PATCH', `/api/contacts/${encodeURIComponent(original.id)}`, {
        revision: original.revision,
        ...fields,
      });
      replaceContact(updated);
      closeEditor();
      showStatus('Contact updated');
    } else {
      const created = await callApi('POST', '/api/contacts', fields);
      state.items = [created, ...state.items];
      renderRows();
      closeEditor();
      showStatus('Contact added');
    }
  } catch (error) {
    const apiError = /** @type {ApiError} */ (error);
    if (apiError.fieldErrors) {
      showFieldErrors(apiError.fieldErrors);
    }
    showError(apiError.message, { canReload: apiError.action === 'reload' });
  } finally {
    setBusy(false);
  }
}

async function reloadEditedContact() {
  const original = state.editing.original;
  if (!original) {
    return;
  }
  const current = readForm();
  const userChanges = collectChanges(original, current);
  setBusy(true);
  showStatus('Loading…');
  try {
    /** @type {Contact} */
    const fresh = await callApi('GET', `/api/contacts/${encodeURIComponent(original.id)}`);
    state.editing.original = { ...fresh };
    replaceContact(fresh);
    for (const name of FIELD_NAMES) {
      formInput(name).value = userChanges[name] ?? fresh[name];
    }
    clearError();
    showStatus('Contact reloaded — your edits are kept, save again');
  } catch (error) {
    showError(/** @type {Error} */ (error).message);
  } finally {
    setBusy(false);
  }
}

/** @param {string} id */
function askToDelete(id) {
  const contact = findContact(id);
  if (!contact) {
    return;
  }
  clearError();
  state.pendingDelete = contact;
  if (contact.isMember) {
    elements.deleteQuestion.textContent = `${displayName(contact)} is a site member — delete them in Members`;
    elements.confirmDelete.hidden = true;
    elements.closeDelete.textContent = 'Close';
  } else {
    elements.deleteQuestion.textContent = `Delete ${displayName(contact)}?`;
    elements.confirmDelete.hidden = false;
    elements.closeDelete.textContent = 'Cancel';
  }
  elements.deleteDialog.showModal();
}

async function confirmDelete() {
  const contact = state.pendingDelete;
  if (!contact || state.isBusy) {
    return;
  }
  setBusy(true);
  showStatus('Deleting…');
  try {
    await callApi('DELETE', `/api/contacts/${encodeURIComponent(contact.id)}`);
    state.items = state.items.filter((candidate) => candidate.id !== contact.id);
    renderRows();
    elements.deleteDialog.close();
    showStatus('Contact deleted');
  } catch (error) {
    elements.deleteDialog.close();
    showError(/** @type {Error} */ (error).message);
  } finally {
    state.pendingDelete = null;
    setBusy(false);
  }
}

/** @type {ReturnType<typeof setTimeout> | undefined} */
let searchTimer;

function onSearchInput() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadPage(null), SEARCH_DEBOUNCE_MS);
}

async function showMode() {
  try {
    const health = await callApi('GET', '/api/health');
    elements.modeBadge.textContent = health.mode === 'demo' ? 'Demo — sample data' : 'Live — your test site';
    elements.modeBadge.classList.add(health.mode === 'demo' ? 'badge-demo' : 'badge-live');
  } catch (error) {
    showError(/** @type {Error} */ (error).message);
  }
}

elements.search.addEventListener('input', onSearchInput);
elements.addContact.addEventListener('click', () => openEditor(null));
elements.cancelEdit.addEventListener('click', closeEditor);
elements.form.addEventListener('submit', saveContact);
elements.reloadContact.addEventListener('click', reloadEditedContact);
elements.prevPage.addEventListener('click', () => loadPage(state.prevCursor));
elements.nextPage.addEventListener('click', () => loadPage(state.nextCursor));
elements.confirmDelete.addEventListener('click', confirmDelete);
elements.closeDelete.addEventListener('click', () => {
  state.pendingDelete = null;
  elements.deleteDialog.close();
});

await showMode();
await loadPage(null);
