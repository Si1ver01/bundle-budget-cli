# bundle-budget-cli

`bundle-budget-cli` — небольшой TypeScript-инструмент для контроля размера JavaScript- и CSS-файлов после сборки. Он сравнивает найденные artifacts с ограничениями из budget-файла и одинаково подходит для локальной разработки и CI.

## Зачем он нужен

Размер bundle легко увеличивается незаметно: достаточно добавить зависимость или крупный asset. `bundle-budget-cli` превращает это ограничение в проверяемое правило. Команда завершает работу с понятным exit code, поэтому её можно добавить в pipeline и остановить сборку при превышении budget.

Проверка выполняется только над локальными файлами. CLI не запускает JavaScript из bundle, не загружает artifacts в сеть и не отправляет данные во внешние сервисы.

## Быстрый старт

Создайте в корне проекта файл `bundle-budget.config.json`:

```json
{
  "root": "dist",
  "include": ["**/*.{js,css}"],
  "budgets": [
    {
      "name": "all-assets",
      "kind": "any",
      "maxBytes": 200000,
      "mode": "raw",
      "include": ["**/*"]
    }
  ]
}
```

После сборки запустите:

```sh
bundle-budget check --config bundle-budget.config.json
```

Для результата, который удобно обработать другим инструментом, используйте JSON-формат:

```sh
bundle-budget report --config bundle-budget.config.json --format json
```

Доступны три режима измерения: `raw` (исходный размер), `gzip` и `brotli`. Режим можно задать в конфигурации через `mode` или переопределить параметром `--mode`.

## Exit codes

| Код | Значение                               |
| --: | -------------------------------------- |
| `0` | Все budget rules пройдены.             |
| `1` | Найдено превышение budget.             |
| `2` | Некорректная команда или конфигурация. |
| `3` | Ошибка чтения файла или compressor.    |

## Конфигурация

- `root` — каталог, относительно которого ищутся artifacts.
- `include` — glob patterns для включения файлов.
- `exclude` — patterns для исключения файлов.
- `budgets` — групповые ограничения с `name`, `kind`, `maxBytes`, `mode` и `include`.
- `perFile` — необязательные ограничения для отдельных relative paths.
- `mode` — режим измерения по умолчанию: `raw`, `gzip` или `brotli`.
- `format` — формат отчёта: `table` или `json`.

Неизвестные keys, duplicate budget names, отрицательные значения и paths с выходом за пределы `root` отклоняются. В отчёты не попадают содержимое файлов, absolute paths, secrets и environment.

## Ограничения `v0.1.0`

В текущую версию не входят watch mode, persistent baselines, dashboards, uploads и vendor integrations. CLI предназначен для детерминированной проверки локальных artifacts; он не заявляет полную performance или security compliance.

## Разработка

Требуемые версии: Node.js `24.18.0` и npm `11.16.0`.

```sh
npm ci
npm run verify
```

`npm run verify` выполняет formatting, lint, security checks, typecheck, tests, build, package check и docs check.
