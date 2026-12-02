import { readCatalogState, catalogHref, selectCatalog, renderCategoryLinks, renderResults } from './render.js';

// Фильтры работают и без JS через GET. В браузере обновляем только каталог,
// сохраняя адрес, историю, состояние формы и положение страницы.
export function initCatalogPage(root) {
  if (!root) return;
  const form = root.querySelector('#catalog-filters');
  const categories = root.querySelector('[data-page-categories]');
  const grid = root.querySelector('[data-catalog-grid]');
  const empty = root.querySelector('[data-catalog-empty]');
  const count = root.querySelector('[data-catalog-count]');
  const disclosure = root.querySelector('.catalog-page__filter-disclosure');
  const mobile = matchMedia('(max-width: 1080px)');
  const setDisclosure = () => { disclosure.open = !mobile.matches; };
  setDisclosure();
  mobile.addEventListener('change', setDisclosure);

  const sliders = [...form.querySelectorAll('[data-range-for]')];
  // Числовые поля остаются источником данных. Пустое поле = без ограничения.
  function syncSliders() {
    for (const slider of sliders) {
      const field = form.elements.namedItem(slider.dataset.rangeFor);
      if (field.value !== '' && Number(field.value) > Number(slider.max)) slider.max = Math.ceil(Number(field.value));
      slider.value = field.value || slider.dataset.rangeDefault;
    }
  }
  function syncForm(state) {
    for (const field of form.elements) {
      if (!field.name) continue;
      if (field.type === 'checkbox') field.checked = state.brands.includes(field.value);
      else if (field.type === 'radio') field.checked = field.value === state.category;
      else field.value = state[field.name] ?? '';
    }
    syncSliders();
  }
  function update(state, { push = true } = {}) {
    const result = selectCatalog(state);
    const url = catalogHref(state);
    if (push && location.pathname + location.search !== url) history.pushState(null, '', url);
    syncForm(state);
    categories.innerHTML = renderCategoryLinks(state);
    grid.innerHTML = renderResults(result);
    empty.hidden = result.total > 0;
    count.textContent = result.total;
  }
  const formState = () => readCatalogState(new URLSearchParams(new FormData(form)));
  function apply(event) {
    event?.preventDefault();
    if (form.reportValidity()) update(formState());
  }
  for (const slider of sliders) {
    slider.hidden = false;
    const field = form.elements.namedItem(slider.dataset.rangeFor);
    slider.addEventListener('input', () => {
      field.value = Number(slider.value) === Number(slider.dataset.rangeDefault) ? '' : slider.value;
    });
    slider.addEventListener('change', () => apply());
    field.addEventListener('input', syncSliders);
    field.addEventListener('change', () => apply());
  }
  form.addEventListener('submit', event => { apply(event); if (mobile.matches) disclosure.open = false; });
  root.addEventListener('change', event => {
    if (event.target.form === form && event.target.matches('select, input[type=checkbox], input[type=radio]')) apply();
  });
  root.addEventListener('click', event => {
    const link = event.target.closest('a[data-page-category], a[data-reset-catalog]');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault();
    const state = readCatalogState(new URL(link.href).searchParams);
    const category = link.dataset.pageCategory;
    update(state);
    // Восстановление клавиатурного фокуса после перерендера навигации.
    if (category !== undefined) [...categories.querySelectorAll('a')].find(item => item.dataset.pageCategory === category)?.focus({preventScroll:true});
  });
  update(readCatalogState(new URLSearchParams(location.search)), {push:false});
  window.addEventListener('popstate', () => update(readCatalogState(new URLSearchParams(location.search)), {push:false}));
}
initCatalogPage(globalThis.document?.querySelector('.catalog-page'));
