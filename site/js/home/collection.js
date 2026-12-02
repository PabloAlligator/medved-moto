import { collection } from '../config/collection.js';
import { findCatalogModel } from '../config/catalog.js';
import { priceDisplay } from '../catalog/render.js';
import { initCollectionDepth } from './collection-depth.js';

export function findCollectionModel(id) {
  return collection.find(model => model.id === id);
}

if (typeof document !== 'undefined') {
  const section = document.querySelector('#collection, [data-collection-root]');
  initCollectionDepth(section);
  const dialog = document.querySelector('#collection-details');
  if (section && dialog) {
    let trigger;
    section.addEventListener('click', event => {
      // Клик по любой части карточки вызывает то же действие, что «Подробнее».
      // Кнопка/ссылка остаётся единственной клавиатурной точкой входа.
      const card = event.target.closest('.collection-card');
      if (card && !event.target.closest('a, button, input, select, textarea, label') && !dialog.open && !window.getSelection()?.toString()) {
        card.querySelector('.collection-card__action')?.click();
        return;
      }
      const button = event.target.closest('[data-collection-details]');
      if (!button || dialog.open) return;
      // Одинаковое поведение карточек, но данные берём из текущего раздела.
      const model = section.matches('[data-collection-root]')
        ? findCatalogModel(button.dataset.collectionDetails)
        : findCollectionModel(button.dataset.collectionDetails);
      if (!model) return;
      trigger = button;
      dialog.querySelector('#collection-dialog-title').textContent = `${model.brand} ${model.title}`;
      const photo = dialog.querySelector('.collection-dialog__image');
      photo.src = model.image;
      photo.alt = model.demo ? `Иллюстрация категории: ${model.category}` : `${model.brand} ${model.title}`;
      dialog.querySelector('.collection-dialog__description').textContent = model.description;
      const price = priceDisplay(model);
      dialog.querySelector('.collection-dialog__note').textContent = `${price.label}: ${price.value}. Наличие и окончательная стоимость уточняются.`;
      dialog.querySelector('.collection-dialog__specs').replaceChildren(...model.specs.map(([label, value, unit]) => {
        const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'), small = document.createElement('small');
        dt.textContent = label; small.textContent = unit; dd.append(value + ' ', small); box.append(dt,dd); return box;
      }));
      dialog.showModal();
    });
    dialog.addEventListener('close', () => trigger?.focus());
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  }
}
