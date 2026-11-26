const form = document.querySelector('#game-form');
const dialog = document.querySelector('#record-dialog');
const formHeading = document.querySelector('#form-heading');
const addButton = document.querySelector('#add-game');
const searchInput = document.querySelector('#game-search');
const genreFilters = document.querySelector('#genre-filters');
const saveNotice = document.querySelector('#save-notice');
const formStatus = document.querySelector('#form-status');
const gamesStatus = document.querySelector('#game-status');
const gamesItems = document.querySelector('#game-items');
const template = document.querySelector('#game-item-template');
const submitButton = form.querySelector('button[type="submit"]');
const cancelEditButton = document.querySelector('#cancel-edit');

const unlockedInput = document.querySelector('#achievementsUnlocked');
const totalInput = document.querySelector('#achievementsTotal');
const progressBar = document.querySelector('#achievement-progress');
const progressValue = document.querySelector('#progress-value');
const imageFile = document.querySelector('#image-file');
const thumbnailInput = document.querySelector('#thumbnail');
const imageCanvas = document.querySelector('#image-canvas');
const savedImage = document.querySelector('#saved-image');
const imageStatus = document.querySelector('#image-status');
const removeImageButton = document.querySelector('#remove-image');

let editingId = null;
let busy = false;
let saveNoticeTimer;
let activeGenre = '';

const genreOrder = ['Action', 'Adventure', 'Exploration', 'RPG', 'Platformer', 'Puzzle', 'Simulation',
  'Strategy', 'Horror', 'Indie', 'Metroidvania', 'Visual Novel', 'Sandbox'];

for (const genre of genreOrder) {
  const option = form.querySelector(`input[name="genres"][value="${genre}"]`);
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.genre = option.value;
  button.textContent = option.nextElementSibling.textContent;
  button.setAttribute('aria-pressed', 'false');
  genreFilters.append(button);
}

genreFilters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-genre]');
  if (!button) return;
  activeGenre = activeGenre === button.dataset.genre ? '' : button.dataset.genre;
  filterItems();
});

searchInput.addEventListener('input', filterItems);

function filterItems() {
  const query = searchInput.value.trim().toLowerCase();
  for (const button of genreFilters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.genre === activeGenre));
  }
  for (const card of gamesItems.children) {
    const title = card.querySelector('.game-title').textContent.toLowerCase();
    const genres = card.querySelector('.game-genres').textContent.split(', ');
    card.hidden = !title.includes(query) || (activeGenre !== '' && !genres.includes(activeGenre));
  }
}

function achievementPercent(unlocked, total) {
  return total > 0 ? Math.max(0, Math.min(100, (unlocked / total) * 100)) : 0;
}

function updateProgress() {
  const unlocked = Number(unlockedInput.value) || 0;
  const total = Number(totalInput.value) || 0;
  const progress = achievementPercent(unlocked, total);
  progressBar.value = progress;
  progressValue.textContent = `${Number(progress.toFixed(1))}%`;
}

unlockedInput.addEventListener('input', updateProgress);
totalInput.addEventListener('input', updateProgress);
updateProgress();

function setBusy(value) {
  busy = value;
  addButton.disabled = value;
  submitButton.disabled = value;
  cancelEditButton.disabled = value;
  imageFile.disabled = value;
  removeImageButton.disabled = value;
  for (const field of form.querySelectorAll('input, select, textarea')) field.disabled = value;
  for (const button of gamesItems.querySelectorAll('button')) button.disabled = value;
}

function showSavedThumbnail() {
  imageCanvas.hidden = true;
  savedImage.hidden = !thumbnailInput.value;
  removeImageButton.hidden = !thumbnailInput.value;
  if (thumbnailInput.value) savedImage.src = `/api/image?id=${encodeURIComponent(thumbnailInput.value)}`;
  else savedImage.removeAttribute('src');
}

function clearForm() {
  editingId = null;
  form.reset();
  thumbnailInput.value = '';
  showSavedThumbnail();
  imageStatus.textContent = '';
  submitButton.textContent = 'Save Game';
  formHeading.textContent = 'New Record';
  formStatus.textContent = '';
  updateProgress();
  for (const field of form.querySelectorAll('[aria-describedby$="-error"]')) {
    field.setCustomValidity('');
    field.removeAttribute('aria-invalid');
    const error = document.getElementById(field.getAttribute('aria-describedby'));
    if (error) error.textContent = '';
  }
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function editItem(item) {
  if (busy) return;
  clearForm();
  editingId = item._id;
  document.querySelector('#title').value = item.title ?? '';
  document.querySelector('#firstPlayed').value = formatDate(item.firstPlayed);
  document.querySelector('#lastPlayed').value = formatDate(item.lastPlayed);
  document.querySelector('#completionDate').value = formatDate(item.completionDate);
  document.querySelector('#playStatus').value = item.playStatus ?? '';
  unlockedInput.value = item.achievementsUnlocked ?? 0;
  totalInput.value = item.achievementsTotal ?? 0;
  document.querySelector('#notes').value = item.notes ?? '';
  thumbnailInput.value = item.thumbnail ?? '';
  for (const checkbox of form.querySelectorAll('input[name="genres"]')) {
    checkbox.checked = (item.genres ?? []).includes(checkbox.value);
  }
  showSavedThumbnail();
  updateProgress();
  submitButton.textContent = 'Save Changes';
  formHeading.textContent = 'Edit Record';
  dialog.showModal();
}

addButton.addEventListener('click', () => {
  if (busy) return;
  clearForm();
  dialog.showModal();
});

cancelEditButton.addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', (event) => {
  if (busy) event.preventDefault();
});
dialog.addEventListener('close', clearForm);

removeImageButton.addEventListener('click', () => {
  thumbnailInput.value = '';
  imageFile.value = '';
  showSavedThumbnail();
  imageStatus.textContent = 'Thumbnail removed from the form.';
});

imageFile.addEventListener('change', async () => {
  const file = imageFile.files[0];
  if (busy || !file) return;
  setBusy(true);
  imageStatus.textContent = 'Preparing and uploading thumbnail…';
  let objectUrl;
  try {
    objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    const size = 640;
    const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
    const context = imageCanvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, size, size);
    context.drawImage(image, (size - image.naturalWidth * scale) / 2, (size - image.naturalHeight * scale) / 2, image.naturalWidth * scale, image.naturalHeight * scale);
    imageCanvas.hidden = false;
    savedImage.hidden = true;
    const blob = await new Promise((resolve) => imageCanvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('Unable to process the image.');
    const upload = new FormData();
    upload.append('file', blob, 'thumbnail.jpg');
    const response = await fetch('/api/image', { method: 'POST', body: upload });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || 'Unable to upload the thumbnail.');
    thumbnailInput.value = body.id;
    showSavedThumbnail();
    imageStatus.textContent = 'Thumbnail uploaded.';
  } catch (error) {
    showSavedThumbnail();
    imageStatus.textContent = error.message || 'Unable to upload the thumbnail.';
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    imageFile.value = '';
    setBusy(false);
  }
});

function validateField(field) {
  if (field.name === 'title') field.setCustomValidity(field.value.trim() ? '' : 'Enter a game title.');
  const valid = field.checkValidity();
  const errorId = field.getAttribute('aria-describedby');
  if (errorId) {
    const error = document.getElementById(errorId);
    if (error) error.textContent = valid ? '' : field.validationMessage;
  }
  field.toggleAttribute('aria-invalid', !valid);
  return valid;
}

function displayDate(value) {
  const date = formatDate(value);
  return date ? date.split('-').map(Number).join('/') : '';
}

function displayLastPlayed(value) {
  const date = formatDate(value);
  if (!date) return '';
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((Date.parse(date) - today) / 86400000);
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (days > 0) return displayDate(value);
  if (days > -30) return relative.format(days, 'day');
  if (days > -365) return relative.format(Math.ceil(days / 30), 'month');
  return relative.format(Math.ceil(days / 365), 'year');
}

async function loadItems() {
  gamesStatus.textContent = 'Loading games…';
  try {
    const response = await fetch('/api/games');
    if (!response.ok) throw new Error('Unable to load games.');
    const items = await response.json();
    const fragment = document.createDocumentFragment();
    for (const item of items) {
      const node = template.content.cloneNode(true);
      node.querySelector('article').dataset.itemId = item._id;
      node.querySelector('.game-title').textContent = item.title;
      node.querySelector('.game-status-label').textContent = item.playStatus ?? '';
      node.querySelector('.game-genres').textContent = item.genres?.length ? item.genres.join(', ') : '';
      node.querySelector('.first-played').textContent = item.firstPlayed ? `First Played: ${displayDate(item.firstPlayed)}` : '';
      node.querySelector('.last-played').textContent = item.lastPlayed ? `Last Played: ${displayLastPlayed(item.lastPlayed)}` : '';
      node.querySelector('.completion-date').textContent = item.completionDate ? `Completed Date: ${displayDate(item.completionDate)}` : '';
      const unlocked = item.achievementsUnlocked ?? 0;
      const total = item.achievementsTotal ?? 0;
      node.querySelector('.achievement-count').textContent = `Achievements: ${unlocked}/${total}`;
      node.querySelector('.card-achievement-progress').value = achievementPercent(unlocked, total);
      node.querySelector('.game-notes').textContent = item.notes ?? '';
      if (item.thumbnail) {
        const image = node.querySelector('.game-image');
        image.hidden = false;
        image.src = `/api/image?id=${encodeURIComponent(item.thumbnail)}`;
        image.addEventListener('error', () => { image.hidden = true; });
        image.alt = `Thumbnail for ${item.title}`;
      }
      const editButton = node.querySelector('.edit-item');
      const deleteButton = node.querySelector('.delete-item');
      editButton.setAttribute('aria-label', `Edit ${item.title}`);
      deleteButton.setAttribute('aria-label', `Delete ${item.title}`);
      editButton.addEventListener('click', () => editItem(item));
      deleteButton.addEventListener('click', () => deleteItem(item, deleteButton.closest('article')));
      fragment.append(node);
    }
    gamesItems.replaceChildren(fragment);
    filterItems();
    gamesStatus.textContent = '';
    return true;
  } catch {
    gamesStatus.textContent = 'Unable to load games. Please refresh the page to try again.';
    return false;
  }
}

async function deleteItem(item, article) {
  if (busy || !confirm(`Delete ${item.title}?`)) return;
  setBusy(true);
  gamesStatus.textContent = 'Deleting game…';
  try {
    const response = await fetch(`/api/game?id=${encodeURIComponent(item._id)}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Unable to delete the game.');
    if (!article.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const squeeze = article.animate(
        [
          { transform: 'scale(1)', opacity: 1 },
          { transform: 'scale(.12, .06)', opacity: 0 },
        ],
        { duration: 240, easing: 'ease-in', fill: 'forwards' },
      );
      await squeeze.finished.catch(() => {});
    }
    article.remove();
    if (editingId === item._id) clearForm();
    await loadItems();
  } catch (error) {
    gamesStatus.textContent = error.message || 'Unable to delete the game.';
  } finally {
    setBusy(false);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  const fields = [...form.querySelectorAll('input[aria-describedby], select[aria-describedby], textarea[aria-describedby]')];
  if (fields.map(validateField).includes(false)) {
    fields.find((field) => field.hasAttribute('aria-invalid'))?.focus();
    return;
  }

  const data = {
    title: document.querySelector('#title').value.trim(),
    genres: [...form.querySelectorAll('input[name="genres"]:checked')].map((checkbox) => checkbox.value),
    playStatus: document.querySelector('#playStatus').value || null,
    achievementsUnlocked: Number(unlockedInput.value || 0),
    achievementsTotal: Number(totalInput.value || 0),
    notes: document.querySelector('#notes').value,
  };
  for (const [fieldName, elementId] of [['firstPlayed', 'firstPlayed'], ['lastPlayed', 'lastPlayed'], ['completionDate', 'completionDate']]) {
    const value = document.getElementById(elementId).value;
    if (value) data[fieldName] = value;
  }
  if (thumbnailInput.value) data.thumbnail = thumbnailInput.value;

  const isEditing = editingId !== null;
  setBusy(true);
  formStatus.textContent = 'Saving game…';
  try {
    const response = await fetch(isEditing ? `/api/game?id=${encodeURIComponent(editingId)}` : '/api/game', {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error || 'Unable to save the game.');
    }
    const createdGame = isEditing ? null : await response.json().catch(() => null);
    if (!isEditing) {
      searchInput.value = '';
      activeGenre = '';
    }
    await loadItems();
    dialog.close();
    if (!isEditing) {
      if (createdGame?._id) {
        const newCard = gamesItems.querySelector(`[data-item-id="${CSS.escape(String(createdGame._id))}"]`);
        newCard?.classList.add('game-card-added');
      }
      clearTimeout(saveNoticeTimer);
      saveNotice.textContent = 'New game record saved';
      saveNoticeTimer = setTimeout(() => { saveNotice.textContent = ''; }, 4000);
    }
  } catch (error) {
    formStatus.textContent = error.message || 'Unable to save the game.';
  } finally {
    setBusy(false);
    if (!dialog.open) addButton.focus();
  }
});

loadItems();
