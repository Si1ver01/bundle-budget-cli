# bundle-budget-cli

`bundle-budget-cli` — TypeScript CLI для проверки размеров JavaScript и CSS artifacts по явному budget-файлу в локальной разработке и CI.

## Быстрый старт

Создайте `bundle-budget.config.json`:

```json
{
  "root": "dist",
  "include": ["**/*.{js,css}"],
  "budgets": [
    { "name": "all-assets", "kind": "any", "maxBytes": 200000, "mode": "raw", "include": ["**/*"] }
  ]
}
```

Запустите `bundle-budget check --config bundle-budget.config.json`. Exit code `0` означает pass, `1` — budget violation, `2` — invalid config/usage, `3` — IO or compressor error. `report --format json` выдаёт versioned machine-readable result.

## Ограничения и безопасность

Проверка работает только с локальными artifacts, не выполняет JavaScript и не загружает файлы в сеть. Пути нормализуются относительно `root`; absolute paths, traversal и symlink targets за пределами root отклоняются. Reports не содержат содержимое файлов, secrets или environment.

Поддерживаются `raw`, `gzip` и `brotli` modes. Watch mode, persistent baselines, dashboards, uploads и vendor integrations не входят в `v0.1.0`.

## Разработка

```sh
npm ci
npm run verify
```
