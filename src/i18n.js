// Translations: EN (default), RU, UZ
export const LANGS = ['en', 'ru', 'uz'];

const dict = {
  en: {
    'meta.title': 'Amir Shukhratov, full-stack JavaScript developer',
    'meta.desc': 'Amir Shukhratov, full-stack JavaScript developer from Urgench, Uzbekistan. Telegram bots, API integrations, business automation and web platforms.',
    'nav.label': 'Sections',
    'nav.lang': 'Language',
    'wall.label': 'A wall of pins that shows a picture of the current section in relief',
    'home.text': 'Full-stack JavaScript developer from Urgench. I build Telegram bots, API integrations and web platforms.',
    'home.type': 'Type any word and the pins will spell it.',
    'home.touch': 'Touch the pins. Swipe to see the next picture.',
    'pegas.text': 'Software that runs a taxi fleet. A driver pays through Paynet, the balance is topped up in Yandex Fleet, and a message arrives in Telegram. No operator in between.',
    'swaply.text': 'A place where people trade skills instead of money: I teach you design, you teach me English. I built the site, the API and the admin panel.',
    'vision.text': 'Registers taxi drivers from a photo of their documents. Google Cloud Vision reads the text and the data goes straight into Yandex.',
    'nav.about': 'About',
    'about.text': 'I write the code, connect the outside services, put it on a Linux server and look after it once it is live. This site runs on that same server.',
    'nav.contact': 'Contact',
    'contact.text': 'Telegram is the quickest way to reach me.',
  },
  ru: {
    'meta.title': 'Амир Шухратов, full-stack JavaScript разработчик',
    'meta.desc': 'Амир Шухратов, full-stack JavaScript разработчик из Ургенча, Узбекистан. Telegram-боты, API-интеграции, автоматизация бизнеса и веб-платформы.',
    'nav.label': 'Разделы',
    'nav.lang': 'Язык',
    'wall.label': 'Стена из штифтов, на которой рельефом показана картинка текущего раздела',
    'home.text': 'Full-stack JavaScript разработчик из Ургенча. Делаю Telegram-ботов, API-интеграции и веб-платформы.',
    'home.type': 'Наберите любое слово, и штифты его напишут.',
    'home.touch': 'Коснитесь штифтов. Смахните, чтобы увидеть следующую картинку.',
    'pegas.text': 'Программа, которая ведёт таксопарк. Водитель платит через Paynet, баланс пополняется в Yandex Fleet, сообщение приходит в Telegram. Без оператора.',
    'swaply.text': 'Здесь обмениваются навыками, а не деньгами: я учу тебя дизайну, ты меня английскому. Я сделал сайт, API и админ-панель.',
    'vision.text': 'Регистрирует водителей такси по фото документов. Google Cloud Vision читает текст, и данные сразу попадают в Yandex.',
    'nav.about': 'Обо мне',
    'about.text': 'Пишу код, подключаю внешние сервисы, запускаю на Linux-сервере и слежу за работой после запуска. Этот сайт работает на том же сервере.',
    'nav.contact': 'Контакты',
    'contact.text': 'Быстрее всего я отвечаю в Telegram.',
  },
  uz: {
    'meta.title': 'Amir Shukhratov, full-stack JavaScript dasturchi',
    'meta.desc': "Amir Shukhratov, Urganchlik full-stack JavaScript dasturchi. Telegram botlar, API integratsiyalar, biznes avtomatizatsiyasi va veb-platformalar.",
    'nav.label': "Bo'limlar",
    'nav.lang': 'Til',
    'wall.label': "Ignalardan iborat devor, unda joriy bo'limning rasmi bo'rtib chiqadi",
    'home.text': 'Urganchlik full-stack JavaScript dasturchiman. Telegram botlar, API integratsiyalar va veb-platformalar yasayman.',
    'home.type': "Istalgan so'zni tering, ignalar uni yozib beradi.",
    'home.touch': "Ignalarga teging. Keyingi rasm uchun yon tomonga suring.",
    'pegas.text': "Taksoparkni yuritadigan dastur. Haydovchi Paynet orqali to'laydi, balans Yandex Fleet'da to'ladi, Telegramga xabar boradi. Orada operator yo'q.",
    'swaply.text': "Bu yerda pul emas, ko'nikma almashiladi: men senga dizayn o'rgataman, sen menga ingliz tili. Sayt, API va admin panelni men yasadim.",
    'vision.text': "Taksi haydovchilarini hujjat rasmi orqali ro'yxatdan o'tkazadi. Google Cloud Vision matnni o'qiydi, ma'lumot to'g'ri Yandex'ga tushadi.",
    'nav.about': 'Men haqimda',
    'about.text': "Kodni yozaman, tashqi servislarni ulayman, Linux serverga chiqaraman va ishga tushgandan keyin ham qarab turaman. Bu sayt ham o'sha serverda ishlaydi.",
    'nav.contact': 'Aloqa',
    'contact.text': 'Telegramda eng tez javob beraman.',
  },
};

let current = 'en';
export const t = (key) => dict[current][key] ?? dict.en[key] ?? key;

function pickInitial() {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  try {
    const saved = localStorage.getItem('lang');
    if (LANGS.includes(saved)) return saved;
  } catch { /* storage blocked */ }
  return 'en';
}

function apply(lang) {
  current = lang;
  document.documentElement.lang = lang;
  document.title = t('meta.title');
  document.querySelector('meta[name="description"]').content = t('meta.desc');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
}

export function initI18n() {
  apply(pickInitial());
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    apply(b.dataset.lang);
    try { localStorage.setItem('lang', current); } catch { /* ignore */ }
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }));
}
