import { categories } from './categories.js';

// Демонстрационный ассортимент, независимый от коллекции главной.
// Названия — существующие модели производителей, наличие и цены не подтверждены.
// До получения товарных фото явно показываем иллюстрацию класса техники.
const kayo = 'https://www.kayomoto.com/';
const yamaha = 'https://www.yamaha-motor.eu/gb/en/motorcycles/';
const demoModel = (id, brand, title, categoryId, engine, power, mass, source, demoPrice, demoBadge, massLabel = 'Масса') => {
  const category = categories.find(item => item.id === categoryId);
  return Object.freeze({
    id, brand, title, category: category.title, image: category.image,
    imageType: 'category-reference', demo: true, source, price: null, demoPrice, demoBadge, stock: null,
    specs: [
      ['Двигатель', engine, 'см³'], ['Мощность', power, 'л. с.'], [massLabel, mass, 'кг'],
    ].map(([label, value, unit]) => [label, value == null ? '—' : String(value).replace('.', ','), value == null ? '' : unit]),
    description: 'Демонстрационная позиция. Изображение показывает класс техники, а не конкретную модель. Комплектацию, цену и наличие необходимо подтвердить.',
  });
};
// Мощность KAYO пересчитана из кВт в метрические л. с. (1 кВт ≈ 1,35962 л. с.).
// Для TT125 и TT140 использованы таблицы характеристик, а не рекламное описание.
export const catalogProducts = Object.freeze([
  demoModel('kayo-tt125', 'KAYO', 'TT125', 'pitbike', 126.6, 9.8, 78, kayo + 'PitBikes/show/15', 79900, 'Новинка', 'Сухая масса'),
  demoModel('kayo-tt140', 'KAYO', 'TT140', 'pitbike', 137.2, 10.9, 79, kayo + 'index.php/PitBikes/show/13', 99900, 'Акция', 'Сухая масса'),
  demoModel('kayo-tt160', 'KAYO', 'TT160', 'pitbike', 155.5, 14.3, 75, kayo + 'index.php/PitBikes/show/12', 124900, 'Хит', 'Сухая масса'),
  demoModel('yamaha-yz125', 'Yamaha', 'YZ125', 'motocross', 125, null, null, yamaha + 'competition/', 699900, 'Хит'),
  demoModel('yamaha-yz250f', 'Yamaha', 'YZ250F', 'motocross', null, null, null, yamaha + 'competition/', 849900, 'Новинка'),
  demoModel('kayo-t2-enduro', 'KAYO', 'T2 ENDURO', 'enduro', 223, 16.3, 111, kayo + 'DirtBikes/show/55', 164900, 'Акция', 'Сухая масса'),
  demoModel('kayo-t4-enduro', 'KAYO', 'T4 ENDURO', 'enduro', 223, 16.3, 113, kayo + 'DirtBikes/show/54', 189900, 'Хит', 'Сухая масса'),
  demoModel('yamaha-tenere-700', 'Yamaha', 'Ténéré 700', 'adventure', null, null, null, yamaha + 'adventure/', 1099900, 'Новинка'),
  demoModel('yamaha-tenere-700-world-raid', 'Yamaha', 'Ténéré 700 World Raid', 'adventure', null, null, null, yamaha + 'adventure/', 1399900, 'Хит'),
  demoModel('yamaha-mt-03', 'Yamaha', 'MT-03', 'street', null, null, null, yamaha + 'hyper-naked/', 549900, 'Акция'),
  demoModel('yamaha-mt-07', 'Yamaha', 'MT-07', 'street', null, null, null, yamaha + 'hyper-naked/', 879900, 'Хит'),
  demoModel('yamaha-r3', 'Yamaha', 'R3', 'sport', 321, 42, 169, 'https://www.yamaha-motor.eu/is/en/motorcycles/supersport/pdp/r3/', 599900, 'Новинка', 'Снаряжённая масса'),
  demoModel('yamaha-r7', 'Yamaha', 'R7', 'sport', null, null, null, yamaha + 'supersport/', 999900, 'Акция'),
  demoModel('kayo-a150', 'KAYO', 'A150', 'atv', 140, 9.9, 122, kayo + 'SportATVs/show/37', 149900, 'Хит', 'Сухая масса'),
  demoModel('polaris-550-indy-sport', 'Polaris', '550 INDY Sport 121', 'snowmobile', null, null, null, 'https://www.polaris.com/en-us/snowmobiles/2023/indy/indy-sport/550-indy-sport-121-2023-sno/', 679900, 'Новинка'),
]);
export const findCatalogModel = id => catalogProducts.find(model => model.id === id);

export const categoryById = id => categories.find(item => item.id === id);

// Соответствие восьми категорий меткам моделей. Новая модель автоматически
// попадает в каталог и нужную категорию, без изменения HTML и фильтров.
const categoryLabels = {
  pitbike: ['питбайк', 'питбайки'],
  motocross: ['кросс', 'кроссовый', 'кроссовые', 'мотокросс'],
  enduro: ['эндуро'],
  adventure: ['турэндуро', 'туристический', 'туристические'],
  street: ['дорожный', 'дорожные'],
  sport: ['спортивный', 'спортивные'],
  atv: ['квадроцикл', 'квадроциклы'],
  snowmobile: ['снегоход', 'снегоходы'],
};
export function categoryModels(id, models = catalogProducts) {
  const labels = Object.hasOwn(categoryLabels, id) ? categoryLabels[id] : undefined;
  if (!labels) return [];
  return models.filter(model => String(model.category ?? '').split('/').some(label => labels.includes(label.trim().toLocaleLowerCase('ru'))));
}
