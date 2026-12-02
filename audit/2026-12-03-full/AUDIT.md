# Полный аудит проекта Color Studio

**Дата:** 2026-12-03  
**Ветка:** `feat/photo-palette`  
**Область:** `src/`, `src-tauri/`, конфиг сборки, тесты, зависимости, доступность, безопасность, web/Tauri совместимость.

## Проверки

| Проверка | Результат |
|---|---|
| `npx tsc --noEmit` | OK |
| `npm test` (Vitest) | OK, **59/59**, 5 файлов |
| `npm run build` (tsc + vite) | OK |
| `npm audit --json` | OK, **0 уязвимостей** |
| Статический просмотр ключевых файлов | Выполнен |
| Поиск опасных паттернов (`dangerouslySetInnerHTML`, `eval`, `innerHTML`, `console.*`, `as any`, `@ts-ignore`) | Не найдено в `src/` |

## Сводка

| Серьёзность | Кол-во | Статус |
|---|---:|---|
| Высокая | 0 | — |
| Средняя | 2 | Исправлено |
| Низкая | 6 | 5 исправлено, 1 принято |
| Инфо | 5 | Принято/заметка |

## Находки и статус

### A-01 · Средняя · Исправлено · Нет runtime-валидации данных из `localStorage`

**Проблема:** `storageGet<T>` возвращал `JSON.parse` как `T` без проверки формы. Повреждённые данные могли ломать рендер/логику.

**Исправление:**
- Добавлен `src/lib/savedPalettes.ts` с `normalizeSavedPalettes`, `normalizeHarmony`, `isHarmonyId`.
- Нормализация проверяет форму записей, HEX-цвета, harmony id, `shares`, `base`, `createdAt`; невалидные записи отбрасываются.
- `src/App.tsx` использует нормализацию при чтении `color-studio:saved` и `color-studio:harmony`.
- Добавлены тесты: `src/lib/savedPalettes.test.ts`.

### A-02 · Средняя · Исправлено · Favicon указан абсолютным путём

**Проблема:** `index.html` использовал `/favicon.svg`, что ломается при `base: "./"` на GitHub Pages subpath.

**Исправление:** путь заменён на `./favicon.svg` в `index.html`.

### A-03 · Низкая · Исправлено · Тост не объявляется screen reader'ом

**Проблема:** тост не имел live region.

**Исправление:** в `src/App.tsx` тосту добавлены `role="status"`, `aria-live="polite"`, `aria-atomic="true"`.

### A-04 · Низкая · Исправлено · `SvSquare` не объявлял значение по оси яркости

**Проблема:** 2D-контрол имел `role="slider"` и `aria-valuenow` только для saturation.

**Исправление:** добавлен `aria-valuetext` с локализованными S/V значениями (`sv.valuetext` в RU/EN), обновлён `src/components/SvSquare.tsx`.

### A-05 · Низкая · Исправлено · `PhotoPalette` мог обновлять state после размонтирования

**Проблема:** async `handleFile` мог вызвать локальные setState после unmount.

**Исправление:** добавлен `mountedRef` guard в `src/components/PhotoPalette.tsx`.

### A-06 · Низкая · Принято/смягчено · Глобальные `dragover/drop` в `PhotoPalette`

**Проблема:** при активном фото-режиме window-level `preventDefault` подавляет браузерное открытие файла, но также блокирует другие гипотетические drop-сценарии.

**Решение:** поведение оставлено намеренно, добавлен поясняющий комментарий в `PhotoPalette.tsx`. Других drop-targets в приложении нет.

### A-07 · Низкая · Исправлено · Недостаточно тестов на backward compatibility сохранённых палитр

**Проблема:** не было тестов на нормализацию старых/повреждённых saved palettes.

**Исправление:** добавлен `src/lib/savedPalettes.test.ts` (валидные harmony/photo записи, старые записи, невалидные записи, нормализация shares/base, не-массивный ввод).

### A-08 · Низкая · Исправлено · `index.html` статически RU, title не локализовался

**Проблема:** `lang` менялся, но `document.title` оставался статическим.

**Исправление:** добавлен ключ `app.title` в RU/EN, `I18nProvider` теперь устанавливает `document.documentElement.lang` и `document.title`.

### A-09 · Инфо · Принято · Dev-сервер строго на порту 1420

`strictPort: true` нужен для Tauri. При занятом порте это ожидаемая ошибка; задокументировано в AGENTS.md.

### A-10 · Инфо · Принято · `@ts-expect-error` для `node:process` в `vite.config.ts`

Небольшой конфигурационный запах; сборка/типизация проходят. Можно исправить позже добавлением `@types/node`.

### A-11 · Инфо · Принято · Сохранённые фото-палитры не хранят исходное изображение

Осознанный компромисс: в localStorage хранятся цвета/доли/метаданные, не изображение. Пересчёт с другим числом цветов после перезагрузки невозможен без повторной загрузки фото.

### A-12 · Инфо · Принято · AGENTS.md был untracked на момент аудита

`AGENTS.md` добавлен в репозитории; решение о коммите — обычный git-процесс.

### A-13 · Инфо · Положительно · Безопасность/поверхность Tauri минимальны

Минимальный Rust backend, только `clipboard-manager`, узкая capability, CSP для prod/dev, `blob:` только где нужен для фото.

## Изменённые файлы в рамках работы по аудиту

- `index.html` — относительный favicon path.
- `src/App.tsx` — нормализация storage, aria-live тост.
- `src/components/SvSquare.tsx` — `aria-valuetext`.
- `src/components/PhotoPalette.tsx` — mounted guard, комментарий по drag/drop.
- `src/i18n/I18nProvider.tsx` — локализация `document.title`.
- `src/i18n/translations.ts` — `app.title`, `sv.valuetext`.
- `src/lib/savedPalettes.ts` — нормализация/валидация сохранённых палитр.
- `src/lib/savedPalettes.test.ts` — тесты нормализации.

## Итог

Все средние и практически значимые низкие находки закрыты или осознанно приняты с фиксацией. Проект проходит типизацию, тесты и production build.