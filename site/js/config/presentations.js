import { sitePath } from '../paths.js';
export const presentations = {
  demo: {
    slug: 'demo', title: 'STN G8 PRO 21/18 ENDURO', model: 'STN G8 PRO', subtitle: 'Кинематографичная презентация',
    overviewSubtitle: 'Свобода начинается там, где заканчивается асфальт.',
    note: 'STN G8 PRO 21/18 ENDURO — спортивный мотоцикл для внедорожных маршрутов. Данные по каталогу Globaldrive; параметры требуют подтверждения перед продажей.',
    accent: '#D71920',
    media: {
      reveal: sitePath('/site/video/demo/reveal.webm'), poster: sitePath('/site/images/demo/poster.webp'), revealed: sitePath('/site/images/demo/revealed.webp'),
      desktop: { path: sitePath('/site/frames/demo/desktop/'), count: 360, fps: 24 },
      mobile: { path: sitePath('/site/frames/demo/mobile/'), count: 180, fps: 12 }
    },
    chapters: [
      { start: 0, end: 0.26, label: 'Экстерьер', kicker: '01 / ДИЗАЙН', heading: 'Геометрия эндуро', description: 'Стальная рама, колёса 21/18 дюймов и дорожный просвет 300 мм. Конструкция STN G8 PRO рассчитана на движение по пересечённой местности.', side: 'left' },
      { start: 0.26, end: 0.50, label: 'Передняя часть', kicker: '02 / УПРАВЛЕНИЕ', heading: 'Точность управления', description: 'Перевёрнутая телескопическая вилка с регулировками и гидравлический дисковый тормоз. Настройка передней подвески позволяет адаптировать мотоцикл к рельефу трассы.', side: 'right' },
      { start: 0.50, end: 0.74, label: 'Двигатель', kicker: '03 / ДВИГАТЕЛЬ', heading: 'В основе — NB300', description: 'Одноцилиндровый четырёхтактный двигатель с жидкостным охлаждением и шестиступенчатой коробкой передач. Изображение внутренних узлов условное.', side: 'left' },
      { start: 0.74, end: 1, label: 'Подвеска', kicker: '04 / ПОДВЕСКА', heading: 'Контроль на рельефе', description: 'Регулируемый задний моноамортизатор и шина 120/90-18. Подвеску можно адаптировать к характеру трассы и условиям езды.', side: 'left' }
    ],
    // Основной экран: значения из таблицы характеристик продавца.
    specs: [
      { label: 'Мощность', value: '28 л.с.' },
      { label: 'Объём двигателя', value: '279 см³' },
      { label: 'Масса', value: '122 кг' }
    ],
    // Полные данные для будущего раздела характеристик. Пока не выводятся на экран.
    technicalSpecs: {
      source: 'https://globaldrive.ru/catalog/mototekhnika/mototsikl-stn-g8-pro-21-18-enduro/',
      sourceNote: 'Таблица продавца: 28 л.с., 279 см³. Описание: около 26 л.с., 279,6 см³. Перед продажей необходимо уточнить.',
      engine: {
        model: 'NB300 (ZS174MN-5A)', powerHp: 28, displacementCc: 279,
        fuelType: 'Бензиновый', cylinders: 1, strokes: 4, cooling: 'Жидкостное',
        starter: 'Электростартер', fuelSystem: 'Карбюратор', carburetor: 'PWK34 PRO',
        fuel: 'АИ-92–95', transmission: 'Механическая', gears: 6, tankLiters: 8.8,
        maxSpeedKmh: 130
      },
      chassis: {
        frontSuspension: 'Перевёрнутая телескопическая вилка, регулируемая',
        rearSuspension: 'Моноамортизатор регулируемый',
        frontBrake: 'Гидравлический дисковый', rearBrake: 'Гидравлический дисковый',
        frontTire: '80/100-21', rearTire: '120/90-18', wheelSize: '21/18'
      },
      dimensions: {
        frame: 'Сталь', lengthCm: 221, widthCm: 82, heightCm: 126,
        seatHeightMm: 920, clearanceMm: 300, wheelbaseMm: 1500, weightKg: 122
      },
      general: { type: 'Эндуро', manufacturingCountry: 'Китай', brandCountry: 'Китай', hasPts: false }
    }
  }
};
