// Translations: EN (default), RU, UZ
export const LANGS = ['en', 'ru', 'uz'];

const dict = {
  en: {
    'meta.title': 'Amir Shukhratov, full-stack JavaScript developer',
    'meta.desc': 'Amir Shukhratov, full-stack JavaScript developer from Urgench, Uzbekistan. Telegram bots, API integrations, business automation and web platforms.',
    'home.title': "Hi, I'm Amir. I make websites and Telegram bots.",
    'home.text': "I live in Urgench, Uzbekistan. My programs do routine work, so people don't have to.",
    'home.go': "See my work",
    'pegas.title': "A taxi driver pays, and the balance tops up by itself.",
    'pegas.text': "This is Park Pegas, my program for a taxi company. The driver pays through Paynet, the money appears in Yandex, and a message arrives in Telegram. Nobody does it by hand.",
    'swaply.title': "People teach each other, without money.",
    'swaply.text': "On Swaply you teach someone design, and they teach you English. I built the whole site.",
    'swaply.go': "Open swaply.uz",
    'vision.title': "One photo, and the driver is registered.",
    'vision.text': "You take a photo of the documents. The program reads the name and numbers and sends them to Yandex. No typing.",
    'about.title': "I stay with the project after it opens.",
    'about.text': "I write the program, put it on the internet and make sure it keeps working. I work with JavaScript, Node.js and React.",
    'contact.title': "Have an idea? Write to me.",
    'contact.text': "I answer fastest in Telegram.",
    'contact.go': "Write in Telegram",
    'nav.lang': "Language",
    'nav.links': "Other links",
    'stage.label': "A 3D object that changes as you scroll: the number 733, a taxi, two people swapping books, a document, a laptop, a chat bubble",
  },
  ru: {
    'meta.title': 'Амир Шухратов, full-stack JavaScript разработчик',
    'meta.desc': 'Амир Шухратов, full-stack JavaScript разработчик из Ургенча, Узбекистан. Telegram-боты, API-интеграции, автоматизация бизнеса и веб-платформы.',
    'home.title': "Привет, я Амир. Делаю сайты и Telegram-ботов.",
    'home.text': "Живу в Ургенче, Узбекистан. Мои программы делают рутинную работу вместо людей.",
    'home.go': "Посмотреть работы",
    'pegas.title': "Таксист платит, и баланс пополняется сам.",
    'pegas.text': "Это Park Pegas, моя программа для таксопарка. Водитель платит через Paynet, деньги появляются в Yandex, а в Telegram приходит сообщение. Вручную ничего делать не нужно.",
    'swaply.title': "Люди учат друг друга без денег.",
    'swaply.text': "На Swaply ты учишь человека дизайну, а он тебя английскому. Весь сайт сделал я.",
    'swaply.go': "Открыть swaply.uz",
    'vision.title': "Одно фото, и водитель зарегистрирован.",
    'vision.text': "Вы фотографируете документы. Программа сама читает имя и номера и отправляет их в Yandex. Печатать не нужно.",
    'about.title': "Я остаюсь с проектом и после запуска.",
    'about.text': "Пишу программу, выкладываю её в интернет и слежу, чтобы всё работало. Работаю с JavaScript, Node.js и React.",
    'contact.title': "Есть идея? Напишите мне.",
    'contact.text': "Быстрее всего я отвечаю в Telegram.",
    'contact.go': "Написать в Telegram",
    'nav.lang': "Язык",
    'nav.links': "Другие ссылки",
    'stage.label': "3D-фигура меняется при прокрутке: число 733, такси, два человека обмениваются книгами, документ, ноутбук, сообщение",
  },
  uz: {
    'meta.title': 'Amir Shukhratov, full-stack JavaScript dasturchi',
    'meta.desc': "Amir Shukhratov, Urganchlik full-stack JavaScript dasturchi. Telegram botlar, API integratsiyalar, biznes avtomatizatsiyasi va veb-platformalar.",
    'home.title': "Salom, men Amirman. Sayt va Telegram botlar yasayman.",
    'home.text': "Urganchda yashayman. Dasturlarim odamlar o'rniga bir xil, zerikarli ishlarni bajaradi.",
    'home.go': "Ishlarimni ko'rish",
    'pegas.title': "Taksichi to'laydi, balansi o'zi to'ladi.",
    'pegas.text': "Bu Park Pegas, taksopark uchun yasagan dasturim. Haydovchi Paynet orqali to'laydi, pul Yandex'da ko'rinadi, Telegramga xabar keladi. Hech kim qo'lda hech narsa qilmaydi.",
    'swaply.title': "Odamlar bir-biriga pulsiz o'rgatadi.",
    'swaply.text': "Swaply saytida siz kimgadir dizayn o'rgatasiz, u sizga ingliz tilini o'rgatadi. Saytni to'liq o'zim yasaganman.",
    'swaply.go': "swaply.uz saytini ochish",
    'vision.title': "Bitta rasm, va haydovchi ro'yxatdan o'tdi.",
    'vision.text': "Hujjatlarni rasmga olasiz. Dastur ism va raqamlarni o'zi o'qib, Yandex'ga yuboradi. Qo'lda yozish shart emas.",
    'about.title': "Ish tugagach ham yoningizdaman.",
    'about.text': "Dasturni yozaman, internetga chiqaraman va to'xtamay ishlashiga qarab turaman. JavaScript, Node.js va React bilan ishlayman.",
    'contact.title': "G'oyangiz bormi? Menga yozing.",
    'contact.text': "Telegramda eng tez javob beraman.",
    'contact.go': "Telegramda yozish",
    'nav.lang': "Til",
    'nav.links': "Boshqa havolalar",
    'stage.label': "Aylantirganda o'zgaradigan 3D shakl: 733 raqami, taksi, kitob almashayotgan ikki kishi, hujjat, noutbuk, xabar",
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
