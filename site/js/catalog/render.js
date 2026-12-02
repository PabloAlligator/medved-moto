import { sitePath } from '../paths.js';
import { categories } from '../config/categories.js';
import { catalogProducts, categoryById, categoryModels } from '../config/catalog.js';

// Данные каталога независимы от эксклюзивной коллекции. Сервер и браузер
// используют одинаковую фильтрацию и шаблон карточек.
const getBrands = models => [...new Set(models.map(model => model.brand))].sort();
export const brands = getBrands(catalogProducts);
const sorts = ['default', 'name', 'engine-asc', 'engine-desc', 'power-asc', 'power-desc'];
const normalize = value => String(value ?? '').toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
const numeric = value => {
  const text = String(value ?? '').trim().replace(',', '.');
  const n = Number(text);
  return text && Number.isFinite(n) && n >= 0 ? n : null;
};
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const checked = value => value ? ' checked' : '';
const selected = value => value ? ' selected' : '';

export function readCatalogState(params = new URLSearchParams(), models = catalogProducts) {
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'default';
  const range = (minKey, maxKey) => {
    const min = numeric(params.get(minKey)), max = numeric(params.get(maxKey));
    return min !== null && max !== null && min > max ? [max, min] : [min, max];
  };
  const [engineMin, engineMax] = range('engineMin', 'engineMax');
  const [powerMin, powerMax] = range('powerMin', 'powerMax');
  return {
    category: categoryById(category) ? category : '',
    brands: getBrands(models).filter(brand => params.getAll('brand').includes(brand)),
    q: (params.get('q') || '').trim().slice(0, 120),
    engineMin, engineMax, powerMin, powerMax,
    sort: sorts.includes(sort) ? sort : 'default',
  };
}

export function catalogHref(state = {}) {
  const params = new URLSearchParams();
  if (state.category) params.set('category', state.category);
  for (const brand of state.brands || []) params.append('brand', brand);
  if (state.q) params.set('q', state.q);
  for (const key of ['engineMin', 'engineMax', 'powerMin', 'powerMax']) {
    if (state[key] != null) params.set(key, state[key]);
  }
  if (state.sort && state.sort !== 'default') params.set('sort', state.sort);
  return sitePath('/catalog') + (params.size ? '?' + params.toString() : '');
}

export function selectCatalog(state, models = catalogProducts) {
  const ids = state.category ? new Set(categoryModels(state.category, models).map(model => model.id)) : null;
  const words = normalize(state.q).split(/\s+/).filter(Boolean);
  const within = (value, min, max) => (min == null && max == null) || (value !== null && (min == null || value >= min) && (max == null || value <= max));
  const filtered = models.filter(model => {
    const text = normalize(`${model.brand} ${model.title} ${model.category} ${model.id}`);
    return (!ids || ids.has(model.id)) && (!state.brands.length || state.brands.includes(model.brand)) &&
      words.every(word => text.includes(word)) &&
      within(numeric(model.specs[0]?.[1]), state.engineMin, state.engineMax) &&
      within(numeric(model.specs[1]?.[1]), state.powerMin, state.powerMax);
  });
  if (state.sort === 'name') filtered.sort((a, b) => `${a.brand} ${a.title}`.localeCompare(`${b.brand} ${b.title}`, 'ru'));
  if (/^(engine|power)-(asc|desc)$/.test(state.sort)) {
    const index = state.sort.startsWith('engine') ? 0 : 1;
    const direction = state.sort.endsWith('desc') ? -1 : 1;
    filtered.sort((a, b) => {
      const x = numeric(a.specs[index]?.[1]), y = numeric(b.specs[index]?.[1]);
      return x === null ? (y === null ? 0 : 1) : y === null ? -1 : (x - y) * direction;
    });
  }
  return { total: filtered.length, models: filtered };
}

const icons = [
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3 9h3l3-4h8v3h3v3h2v7h-5l-2 2H8l-3-3H3zM10 2h6M1 10v6"/></svg>',
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M13 1 4 14h7l-1 9 10-14h-7z"/></svg>',
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M6 8h12l3 13H3z"/><circle cx="12" cy="5" r="3"/></svg>',
];

// Карточки главной и каталога: одинаковая разметка, CSS и обработчики глубины.
export function priceDisplay(model) {
  const confirmed = typeof model.price === 'number' && Number.isFinite(model.price) && model.price > 0;
  const amount = confirmed ? model.price : model.demoPrice;
  return {
    label: 'Цена',
    value: amount ? new Intl.NumberFormat('ru-RU').format(amount) + ' ₽' : 'По запросу',
  };
}

export function renderCard(model) {
  const title = `${model.brand} ${model.title}`;
  const badge = model.presentation ? 'Эксклюзив' : model.demoBadge || 'Наличие уточняется';
  const badgeClass = model.presentation ? ' collection-card__stock--exclusive' : model.demoBadge === 'Акция' ? ' collection-card__stock--sale' : model.demoBadge === 'Новинка' ? ' collection-card__stock--new' : '';
  const price = priceDisplay(model);
  const action = model.presentation
    ? `<a class="collection-card__action ui-button ui-button--primary" href="${escape(model.presentation)}" aria-label="Подробнее: ${escape(title)}">Подробнее</a>`
    : `<button type="button" class="collection-card__action ui-button" data-collection-details="${escape(model.id)}" aria-haspopup="dialog" aria-label="Подробнее: ${escape(title)}">Подробнее</button>`;
  return `<article class="collection-card" data-model="${escape(model.id)}">
    <div class="collection-card__heading">
      <span class="collection-card__stock${badgeClass}">${escape(badge)}</span>
      <p class="collection-card__category">${escape(model.brand)} / ${escape(model.category)}</p>
      <h3>${escape(model.title)}</h3>
    </div>
    <div class="collection-card__visual collection-card__visual--cutout">
      <img src="${escape(model.image)}" alt="${escape(model.demo ? `Иллюстрация категории: ${model.category}` : title)}" loading="lazy" decoding="async" />
    </div>
    <div class="collection-card__body">
      <dl class="collection-card__specs">${model.specs.map(([label, value, unit], index) => `<div><dt>${escape(label)}</dt><dd>${icons[index] || ''}<span>${escape(value)} <small>${escape(unit)}</small></span></dd></div>`).join('')}</dl>
      <p class="collection-card__price"><span>${escape(price.label)}</span><strong>${escape(price.value)}</strong></p>
      ${action}
    </div>
  </article>`;
}

export function renderCategoryLinks(state) {
  return [{id:'', title:'Все модели'}, ...categories].map(category => {
    const active = state.category === category.id;
    const image = category.image ? `<img src="${escape(category.image)}" alt="" decoding="async" />` : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';
    return `<a class="catalog-page__category${active ? ' is-active' : ''}" data-page-category="${escape(category.id)}" href="${escape(catalogHref({...state, category:category.id}))}"${active ? ' aria-current="true"' : ''}>${image}<span>${escape(category.title)}</span></a>`;
  }).join('');
}

const sortOptions = [['default','По умолчанию'], ['name','По названию'], ['engine-asc','Объём: по возрастанию'], ['engine-desc','Объём: по убыванию'], ['power-asc','Мощность: по возрастанию'], ['power-desc','Мощность: по убыванию']];
export function renderFilters(state) {
  // Два нативных ползунка дублируют числовые поля, не меняя GET-контракт формы.
  const range = (title, key, unit, open = false) => {
    const spec = key === 'engine' ? 0 : 1;
    const step = key === 'engine' ? 1 : .1;
    const ceiling = Math.max(key === 'engine' ? 1000 : 150, Math.ceil(Math.max(0, ...catalogProducts.map(model => numeric(model.specs[spec]?.[1]) || 0), state[key+'Min'] || 0, state[key+'Max'] || 0)));
    const field = (side, label, fallback) => `<label>${label}, ${unit}<input type="number" min="0" step="any" name="${key+side}" value="${escape(state[key+side])}" inputmode="decimal" placeholder="${label}" /><input type="range" data-range-for="${key+side}" data-range-default="${fallback}" aria-label="${title}: ${label.toLowerCase()}" min="0" max="${ceiling}" step="${step}" value="${state[key+side] ?? fallback}" hidden /></label>`;
    return `<details class="catalog-page__group"${open ? ' open' : ''}><summary>${title}</summary><div class="catalog-page__range">${field('Min','От',0)}${field('Max','До',ceiling)}</div></details>`;
  };
  return `<div class="catalog-page__filter-head"><h2>Фильтры</h2><a href="${escape(sitePath('/catalog'))}" data-reset-catalog>Сбросить</a></div>
    <details class="catalog-page__group" open><summary>Категория</summary><fieldset aria-label="Категория">${[{id:'',title:'Все модели'}, ...categories].map(c => `<label><input type="radio" name="category" value="${escape(c.id)}"${checked(state.category===c.id)} />${escape(c.title)}</label>`).join('')}</fieldset></details>
    <details class="catalog-page__group" open><summary>Бренд</summary><fieldset aria-label="Бренд">${brands.map(brand => `<label><input type="checkbox" name="brand" value="${escape(brand)}"${checked(state.brands.includes(brand))} />${escape(brand)}</label>`).join('')}</fieldset></details>
    ${range('Объём двигателя','engine','см³',true)}${range('Мощность','power','л. с.')}
    <button class="ui-button ui-button--primary catalog-page__apply" type="submit" form="catalog-filters">Показать модели</button>`;
}
export function renderToolbar(state, result) {
  return `<p class="catalog-page__count" role="status" aria-live="polite">Найдено: <strong data-catalog-count>${result.total}</strong></p>
    <label class="catalog-page__search"><span>Поиск</span><input type="search" form="catalog-filters" name="q" value="${escape(state.q)}" placeholder="Модель или бренд" maxlength="120" enterkeyhint="search" /></label>
    <label class="catalog-page__sort"><span>Сортировка</span><select name="sort" form="catalog-filters">${sortOptions.map(([value,label]) => `<option value="${value}"${selected(state.sort===value)}>${label}</option>`).join('')}</select></label>`;
}
export function renderResults(result) {
  return result.models.map(renderCard).join('');
}
