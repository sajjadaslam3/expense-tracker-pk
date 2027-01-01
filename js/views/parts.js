// Pieces used by more than one view.

import { money, toPaisa } from '../format.js';
import { t } from '../i18n.js';
import { category } from '../state.js';
import { colourStyle, esc, tile } from '../ui.js';

function limitText(spent, limit) {
  if (spent > limit) return t('Over the {0} limit by {1}', money(limit), money(spent - limit));
  if (spent >= limit * 0.8) {
    return t('Close to limit: {0} left of {1}', money(limit - spent), money(limit));
  }
  return t('{0} left of {1}', money(limit - spent), money(limit));
}

/**
 * One bar per category. `rows` is a list of [categoryId, paisa], and `max` is
 * the amount that fills a whole bar. With `showLimits`, each bar also marks
 * the category's monthly limit.
 */
export function categoryBars(rows, max, showLimits = false) {
  return rows
    .map(([id, spent]) => {
      const c = category(id);
      const name = esc(t(c.name));
      const limit = showLimits ? toPaisa(c.limit) : 0;
      const mark = limit ? `<u style="left:${(limit / max) * 100}%"></u>` : '';
      const note = limit
        ? `<span class="lim ${spent > limit ? 'over' : ''}">${limitText(spent, limit)}</span>`
        : '';
      return `
        <button class="bar" data-act="edit-category" data-id="${esc(id)}" aria-label="${name}, ${money(spent)}">
          ${tile(c)}
          <span>
            <span class="row"><span>${name}</span><span class="num">${money(spent)}</span></span>
            <span class="track" style="${colourStyle(c.colour)}"><i style="width:${(spent / max) * 100}%"></i>${mark}</span>
            ${note}
          </span>
        </button>`;
    })
    .join('');
}
