# Harrix-ListWithFilter.js

Фильтруемый иерархический список для браузера. Без зависимостей (vanilla JavaScript).

Библиотека переписана с устаревшего jQuery-плагина. Настройки и примеры режимов взяты из старого шаблона сайтов Harrix (`sidebar.html`); в текущем Harrix-HTML-Template этой библиотеки уже нет.

Подсказок / тултипов к статьям в старой библиотеке не было. Ближайший механизм — атрибут `data-value`: на экране одна подпись, а поиск идёт по другой строке.

## Быстрый старт

```html
<link rel="stylesheet" href="src/list-with-filter.css" />

<div class="list-with-filter" id="demo">
  <div class="div-input">
    <input class="input-filter" type="search" placeholder="Поиск…" />
    <div class="search-icon" aria-hidden="true"></div>
    <button type="button" class="search-clear" aria-label="Очистить"></button>
  </div>
  <div class="buttons">
    <a href="#" class="button-expand">Развернуть всё</a> |
    <a href="#" class="button-collapse">Свернуть всё</a>
  </div>
  <ul class="ul-root">
    <li>
      Функции
      <ul>
        <li>
          По работе с матрицами
          <ul>
            <li>Add</li>
            <li>Minus</li>
          </ul>
        </li>
      </ul>
    </li>
  </ul>
  <div class="only-li"></div>
  <div class="no-results">Ничего не найдено</div>
</div>

<script src="src/list-with-filter.js"></script>
<script>
  new ListWithFilter("#demo", {
    style: "arrows",
    expandDepth: "all",
    results: "tree",
    showExpandCollapseAll: true,
  });
</script>
```

Живые примеры: [example/index.html](example/index.html) (открыть в браузере, сборка не нужна).

## Конструктор

```js
new ListWithFilter(root, options);
new ListWithFilter(list, input, options);
```

| Аргумент | Тип | Описание |
| --- | --- | --- |
| `root` | `string \| Element` | Контейнер `.list-with-filter` (внутри ищутся `.ul-root` и `.input-filter`) |
| `list` | `string \| Element` | Корневой `<ul>` |
| `input` | `string \| Element` | Поле поиска |
| `options` | `object` | Настройки |

Кнопки и служебные блоки по умолчанию ищутся внутри корня:

| Класс | Назначение |
| --- | --- |
| `.input-filter` | Поле поиска |
| `.search-clear` | Очистить запрос |
| `.button-expand` / `.button-collapse` | Развернуть / свернуть всё |
| `.buttons` | Обёртка этих кнопок |
| `.ul-root` | Корневой список |
| `.only-li` | Контейнер для режима `leaves` |
| `.no-results` | Сообщение «ничего не найдено» |

Их же можно передать явно: `clearButton`, `expandButton`, `collapseButton`, `buttonsContainer`, `noResults`, `onlyLeavesContainer`, `list`, `input`.

## Поведение фильтра

Дерево **не перестраивается и не сортируется**. Скрываются только ветки, которые не совпали и не содержат совпадений. Порядок пунктов в DOM сохраняется.

### Пример: запрос «мат»

Дерево:

- Функции
  - По работе с матрицами
    - Add
    - Minus

В режиме `results: 'tree'` (по умолчанию):

1. Остаётся раздел «По работе с матрицами» (и предки по пути).
2. Вложенный список **сворачивается**: `Add` и `Minus` не видны, но остаются в DOM в том же порядке.
3. Клик по разделу снова раскрывает подпункты.
4. Пока текст запроса не изменился, ручное раскрытие не сбрасывается.
5. Очистка поля возвращает раскрытие, которое было до фильтра (`rememberCollapse: true`).

Клик по ссылке внутри пункта дерево не сворачивает.

Текст для поиска берётся **только из собственного текста пункта** (без текста вложенных `ul` и без счётчика). Поэтому родитель не «наследует» слова детей.

## Настройки

### `results` — как показывать совпадения

| Значение | Было | Поведение |
| --- | --- | --- |
| `'tree'` | `'default'` | Путь к совпадениям; если совпал только раздел — дети свёрнуты, но раскрываемы |
| `'with-sublists'` | `'with-sublists'` | У совпавшего пункта остаётся всё поддерево; группы без собственного совпадения начинаются свёрнутыми |
| `'leaves'` | `'only-leafs'` | Дерево скрыто; совпавшие листья — плоским списком в `.only-li` |

### `expandDepth` — начальное раскрытие

Отдельных «уровней 1–3» в старом коде не было; были режимы `all` / `none` / `first-open` / `close-last-ul`. Новая опция обобщает их:

| Значение | Старый `collapsedStart` | Смысл |
| --- | --- | --- |
| `0` | `'all'` | Всё свёрнуто |
| `1` | `'first-open'` | Открыт первый вложенный уровень |
| `2`, `3`, … | — | Открыто на N уровней |
| `'all'` | `'none'` | Всё раскрыто |
| `'all-but-last'` | `'close-last-ul'` | Закрыты только самые глубокие списки |

До инициализации вложенные `ul` скрыты CSS (класс `is-ready` на контейнере), чтобы не мигало полное дерево.

### `searchIn` — где искать

| Значение | Старый `searchBy` | Смысл |
| --- | --- | --- |
| `'text'` | `'content'` | Видимая подпись пункта |
| `'value'` | `'value'` | Атрибут `data-value` (пустой → откат к подписи) |
| `'text+value'` | — | Совпадение по подписи **или** по `data-value` |

Пример: на экране `Add`, в разметке `data-value="Add котовлас"` — запрос `кот` находит пункт при `searchIn: 'value'`.

### `match` — как сравнивать

| Значение | Смысл |
| --- | --- |
| `'includes'` | Подстрока без учёта регистра (как раньше) |
| `'starts-with'` | Совпадение с начала строки |
| `function (text, query) => boolean` | Своя функция (старое `functionSearch`) |

Запрос и текст перед сравнением приводятся к нижнему регистру (для встроенных режимов).

### Остальные опции

| Опция | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `style` | `string` | `'default'` | `'arrows'` — шеврон у веток; `'none'` — без маркеров; `'default'` — обычные маркеры |
| `count` | `string` | `'none'` | Счётчик у веток: `'none'`, `'leaves'`, `'all'` |
| `countWhileFiltering` | `string` | `'hide'` | При фильтре: `'hide'`, `'keep'`, `'update'` |
| `showZeroCount` | `boolean` | `true` | Показывать счётчик, если он 0 |
| `rememberCollapse` | `boolean` | `true` | После очистки запроса вернуть раскрытие до фильтра |
| `showExpandCollapseAll` | `boolean` | `false` | Показать кнопки «развернуть / свернуть всё» (во время фильтра скрываются) |
| `leafPadding` | `string` | `'default'` | `'default'`, `'left-leafs'`, `'none'` |
| `changeCursor` | `boolean` | `true` | `pointer` на листьях |

### Алиасы старых имён

Старые ключи из jQuery-версии принимаются и мапятся на новые:

| Старое | Новое |
| --- | --- |
| `collapsedStart` | `expandDepth` |
| `showFilterResults` | `results` |
| `searchBy` | `searchIn` |
| `functionSearch` | `match` |
| `listStyle` | `style` |
| `countItems` | `count` |
| `countItemsInFilter` | `countWhileFiltering` |
| `showZeroCountItems` | `showZeroCount` |
| `rememberStateBeforeFiltering` | `rememberCollapse` |
| `showCollapsedExpndedAll` / `showCollapsedExpandedAll` | `showExpandCollapseAll` |
| `paddingLi` | `leafPadding` |

Строковые значения тоже понимаются в старом виде (`'only-leafs'`, `'all-li'`, `'content'`, `'first-open'` и т.д.).

## Методы

| Метод | Описание |
| --- | --- |
| `expandAll()` | Раскрыть все вложенные списки |
| `collapseAll()` | Свернуть все вложенные списки |
| `clearFilter()` | Очистить поле и восстановить список |
| `destroy()` | Снять обработчики событий |

## Разметка с `data-value`

```html
<li data-value="Add котовлас"><span>Add</span></li>
```

- На экране: `Add`
- Поиск при `searchIn: 'value'`: строка `Add котовлас`

Это замена отдельным «подсказкам» к пунктам: скрытые ключевые слова живут в `data-value`, а не в тултипе.

## Лицензия

MIT — см. [LICENSE.md](LICENSE.md).
