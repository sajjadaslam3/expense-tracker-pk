// The form for adding, changing and removing a category.

import { CATEGORY_ICONS, COLOURS } from '../config.js';
import { parseNumber } from '../format.js';
import { t } from '../i18n.js';
import { category, newId, state, store } from '../state.js';
import { $, saveAndClose, saveQuietly, showError, tile, toast } from '../ui.js';
import { pickCategory } from './entry.js';

let form = {};

const put = (c) => store.update((data) => void (data.categories[c.id] = c));

function open(existing) {
  form = existing
    ? { ...existing, editing: true }
    : {
        id: newId(),
        name: '',
        icon: 'tag',
        colour: state.categories.length % COLOURS.length,
        order: Date.now(),
      };
  $('category-name').value = t(form.name);
  $('category-limit').value = form.limit || '';
  showError('category-error');
  draw();
  $('category-dialog').showModal();
}

function draw() {
  $('category-title').textContent = t(form.editing ? 'Edit category' : 'New category');
  $('category-remove').hidden = !form.editing;
  $('category-icons').innerHTML = CATEGORY_ICONS.map(
    (name) =>
      `<button type="button" data-act="category-icon" data-id="${name}" aria-label="${name}" aria-pressed="${name === form.icon}">${tile({ icon: name, colour: form.colour })}</button>`,
  ).join('');
  $('category-colours').innerHTML = COLOURS.map(
    (colour, i) =>
      `<button type="button" data-act="category-colour" data-id="${i}" aria-label="Colour ${i + 1}" aria-pressed="${i === form.colour}"><span class="tile" style="--k:${colour}"></span></button>`,
  ).join('');
}

function submit(event) {
  event.preventDefault();
  let name = $('category-name').value.trim();
  // Keep the English name when the user did not touch its translation.
  if (form.editing && name === t(form.name)) name = form.name;
  const limitText = $('category-limit').value.trim();
  const limit = limitText ? parseNumber(limitText) : 0;

  if (!name) return showError('category-error', 'Give the category a name.');
  const typed = name.toLowerCase();
  const same = state.categories.find(
    (c) => c.id !== form.id && [c.name, t(c.name)].some((n) => n.toLowerCase() === typed),
  );
  if (same) {
    return showError(
      'category-error',
      same.hidden
        ? 'This category was removed earlier. Restore it from the Accounts page.'
        : 'You already have this category.',
    );
  }
  if (Number.isNaN(limit) || limit < 0) {
    return showError('category-error', 'Enter the limit as a number, or leave it empty.');
  }

  const { id, icon, colour, order, editing } = form;
  saveAndClose('category-dialog', 'category-error', () => {
    put({ id, name, icon, colour, order, limit, hidden: false });
    if ($('entry-dialog').open && !editing) pickCategory(id);
    toast('Category saved');
  });
}

const restore = (id) =>
  saveQuietly(() => put({ ...category(id), hidden: false }), 'Category restored');

function remove() {
  if (state.categories.filter((c) => !c.hidden).length < 2) {
    return showError('category-error', 'Keep at least one category.');
  }
  const { id } = form;
  saveAndClose('category-dialog', 'category-error', () => {
    put({ ...category(id), hidden: true });
    toast('Category removed. Its past entries stay.', () => restore(id));
  });
}

export const categoryActions = {
  'new-category': () => open(),
  'edit-category': (id) => {
    const existing = state.categories.find((c) => c.id === id);
    if (existing) open(existing);
  },
  'category-icon': (name) => {
    form.icon = name;
    draw();
  },
  'category-colour': (index) => {
    form.colour = Number(index);
    draw();
  },
  'remove-category': remove,
  'restore-category': restore,
};

export function setUpCategoryForm() {
  $('category-form').addEventListener('submit', submit);
}
