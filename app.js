/*
  УМНОЕ ПОРТФОЛИО
  Что умеет:
  1) показывает список проектов (карточки)
  2) фильтрует по сложности
  3) фильтрует по технологиям (можно выбрать несколько)
  4) делает поиск по названию/описанию
  5) сортирует
  6) сохраняет выбранные фильтры в localStorage
*/

/* ===== 1) ДАННЫЕ: список проектов (как "база") =====
   Здесь мы просто описываем проекты.
   Позже ты заменишь на свои реальные.
*/
const PROJECTS = [
  {
    id: "p1",
    title: "Лендинг для кофейни",
    desc: "Адаптивная страница с кнопкой заказа и формой обратной связи.",
    year: 2025,
    difficulty: "easy",                 // easy / medium / hard
    tech: ["HTML", "CSS", "JS"]         // технологии проекта
  },
  {
    id: "p2",
    title: "Каталог картин",
    desc: "Сетка карточек, фильтр по категориям, модальное окно.",
    year: 2025,
    difficulty: "medium",
    tech: ["HTML", "CSS", "JS", "DOM"]
  },
  {
    id: "p3",
    title: "ToDo с сохранением",
    desc: "Добавление/удаление задач + сохранение в localStorage.",
    year: 2024,
    difficulty: "medium",
    tech: ["JS", "LocalStorage"]
  },
  {
    id: "p4",
    title: "Мини-магазин",
    desc: "Корзина, подсчёт суммы, сортировка товаров.",
    year: 2024,
    difficulty: "hard",
    tech: ["JS", "DOM", "LocalStorage"]
  },
  {
    id: "p5",
    title: "Портфолио дизайнера",
    desc: "Страницы проектов, меню, аккуратный UI.",
    year: 2023,
    difficulty: "easy",
    tech: ["HTML", "CSS"]
  }
];

/* ===== 2) НАСТРОЙКИ ДЛЯ localStorage =====
   localStorage — память браузера (ключ -> значение).
   Мы сохраняем выбранные фильтры, чтобы после обновления страницы всё осталось.
*/
const STORAGE_KEY = "smartPortfolioFilters.v1";

/* Состояние по умолчанию (если пользователь ещё ничего не выбирал) */
const DEFAULT_STATE = {
  search: "",          // строка поиска
  difficulty: "all",   // all / easy / medium / hard
  sort: "new",         // new / old / title
  techSelected: []     // выбранные технологии, например ["JS", "DOM"]
};

/* ===== 3) ДОСТАЁМ ЭЛЕМЕНТЫ СО СТРАНИЦЫ (DOM) =====
   В HTML у нас есть элементы с id. Здесь мы получаем к ним доступ.
*/
const cardsEl = document.getElementById("cards");
const emptyEl = document.getElementById("empty");
const resultCountEl = document.getElementById("resultCount");
const activeFiltersTextEl = document.getElementById("activeFiltersText");

const searchInput = document.getElementById("searchInput");
const difficultySelect = document.getElementById("difficultySelect");
const sortSelect = document.getElementById("sortSelect");
const techList = document.getElementById("techList");
const resetBtn = document.getElementById("resetBtn");

/* ===== 4) ФУНКЦИИ ДЛЯ СОХРАНЕНИЯ/ЗАГРУЗКИ СОСТОЯНИЯ ===== */

/* Загружаем сохранённые фильтры из localStorage */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };

    const parsed = JSON.parse(raw);

    // "защита от ошибок": проверяем данные
    return {
      search: typeof parsed.search === "string" ? parsed.search : "",
      difficulty: ["all", "easy", "medium", "hard"].includes(parsed.difficulty) ? parsed.difficulty : "all",
      sort: ["new", "old", "title"].includes(parsed.sort) ? parsed.sort : "new",
      techSelected: Array.isArray(parsed.techSelected) ? parsed.techSelected : []
    };
  } catch {
    // если что-то сломано в localStorage — возвращаем стандарт
    return { ...DEFAULT_STATE };
  }
}

/* Сохраняем фильтры в localStorage */
function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* ===== 5) ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ (для фильтрации/сортировки) ===== */

/* Собираем все технологии из всех проектов (чтобы создать чекбоксы) */
function getAllTech(projects) {
  const set = new Set();
  projects.forEach(p => p.tech.forEach(t => set.add(t)));
  return Array.from(set).sort((a, b) => a.localeCompare(b, "ru"));
}

/* Читаемое название сложности (для карточек) */
function difficultyLabel(value) {
  if (value === "easy") return "Лёгкая";
  if (value === "medium") return "Средняя";
  if (value === "hard") return "Сложная";
  return "Все";
}

/* Сортировка списка проектов */
function sortProjects(list, sortValue) {
  const copy = [...list]; // создаём копию, чтобы не портить исходник

  if (sortValue === "title") {
    copy.sort((a, b) => a.title.localeCompare(b.title, "ru"));
    return copy;
  }

  if (sortValue === "old") {
    copy.sort((a, b) => a.year - b.year);
    return copy;
  }

  // sortValue === "new"
  copy.sort((a, b) => b.year - a.year);
  return copy;
}

/* Проверка: подходит ли проект под строку поиска */
function matchesSearch(project, q) {
  if (!q) return true; // если поиска нет — подходит всё
  const text = (project.title + " " + project.desc).toLowerCase();
  return text.includes(q.toLowerCase().trim());
}

/* Проверка: подходит ли проект под сложность */
function matchesDifficulty(project, diff) {
  if (diff === "all") return true;
  return project.difficulty === diff;
}

/* Проверка: подходит ли проект под выбранные технологии
   Мы сделали правило: проект подходит, если содержит ВСЕ выбранные технологии.
*/
function matchesTech(project, selected) {
  if (!selected.length) return true;
  return selected.every(t => project.tech.includes(t));
}

/* ===== 6) ОТРИСОВКА (рендер) интерфейса ===== */

/* Создаём чекбоксы технологий (динамически) */
function renderTechChips(allTech, state) {
  techList.innerHTML = "";

  allTech.forEach(tech => {
    // делаем id без пробелов
    const id = `tech_${tech.replace(/\s+/g, "_")}`;

    // label-чип
    const label = document.createElement("label");
    label.className = "chip";
    label.setAttribute("for", id);

    // checkbox
    const input = document.createElement("input");
    input.type = "checkbox";
    input.id = id;
    input.value = tech;
    input.checked = state.techSelected.includes(tech);

    // текст рядом с чекбоксом
    const span = document.createElement("span");
    span.textContent = tech;

    label.append(input, span);
    techList.append(label);

    // когда пользователь ставит/убирает галочку
    input.addEventListener("change", () => {
      if (input.checked) {
        if (!state.techSelected.includes(tech)) state.techSelected.push(tech);
      } else {
        state.techSelected = state.techSelected.filter(t => t !== tech);
      }

      saveState(state);
      render(state); // обновляем карточки
    });
  });
}

/* Рисуем карточки проектов */
function renderCards(projects) {
  cardsEl.innerHTML = "";

  projects.forEach(p => {
    const card = document.createElement("article");
    card.className = "card";

    const top = document.createElement("div");
    top.className = "card__top";

    const h3 = document.createElement("h3");
    h3.className = "card__title";
    h3.textContent = p.title;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = `${difficultyLabel(p.difficulty)} • ${p.year}`;

    top.append(h3, badge);

    const desc = document.createElement("p");
    desc.className = "card__desc";
    desc.textContent = p.desc;

    const tags = document.createElement("div");
    tags.className = "tagrow";
    p.tech.forEach(t => {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = t;
      tags.append(tag);
    });

    card.append(top, desc, tags);
    cardsEl.append(card);
  });
}

/* Пишем текст “какие фильтры сейчас включены” */
function renderActiveFiltersText(state) {
  const parts = [];

  if (state.search.trim()) parts.push(`поиск: “${state.search.trim()}”`);
  if (state.difficulty !== "all") parts.push(`сложность: ${difficultyLabel(state.difficulty)}`);
  if (state.techSelected.length) parts.push(`технологии: ${state.techSelected.join(", ")}`);

  activeFiltersTextEl.textContent = parts.length
    ? `Активные фильтры — ${parts.join(" • ")}`
    : "Фильтры не выбраны";
}

/* Главная функция: применить фильтры -> отсортировать -> показать */
function render(state) {
  // 1) фильтруем
  const filtered = PROJECTS
    .filter(p => matchesSearch(p, state.search))
    .filter(p => matchesDifficulty(p, state.difficulty))
    .filter(p => matchesTech(p, state.techSelected));

  // 2) сортируем
  const sorted = sortProjects(filtered, state.sort);

  // 3) обновляем счётчик + текст
  resultCountEl.textContent = String(sorted.length);
  renderActiveFiltersText(state);

  // 4) показываем “пусто”, если ничего не найдено
  if (sorted.length === 0) emptyEl.classList.remove("hidden");
  else emptyEl.classList.add("hidden");

  // 5) рисуем карточки
  renderCards(sorted);
}

/* ===== 7) ЗАПУСК ПРОГРАММЫ (инициализация) ===== */

// 1) читаем сохранённые фильтры
const state = loadState();

// 2) переносим состояние в поля (чтобы пользователь видел, что сохранено)
searchInput.value = state.search;
difficultySelect.value = state.difficulty;
sortSelect.value = state.sort;

// 3) рисуем чекбоксы технологий
const allTech = getAllTech(PROJECTS);
renderTechChips(allTech, state);

// 4) рисуем карточки
render(state);

/* ===== 8) СЛУШАЕМ ДЕЙСТВИЯ ПОЛЬЗОВАТЕЛЯ (events) ===== */

// пользователь вводит поиск
searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  saveState(state);
  render(state);
});

// меняет сложность
difficultySelect.addEventListener("change", () => {
  state.difficulty = difficultySelect.value;
  saveState(state);
  render(state);
});

// меняет сортировку
sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  saveState(state);
  render(state);
});

// кнопка “сбросить фильтры”
resetBtn.addEventListener("click", () => {
  // возвращаем дефолт
  state.search = DEFAULT_STATE.search;
  state.difficulty = DEFAULT_STATE.difficulty;
  state.sort = DEFAULT_STATE.sort;
  state.techSelected = [...DEFAULT_STATE.techSelected];

  saveState(state);

  // обновляем поля
  searchInput.value = state.search;
  difficultySelect.value = state.difficulty;
  sortSelect.value = state.sort;

  // заново рисуем чекбоксы (чтобы снять галочки)
  renderTechChips(allTech, state);

  // обновляем список
  render(state);
});
