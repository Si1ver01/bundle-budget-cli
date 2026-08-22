# CI

Запускайте `bundle-budget check --config bundle-budget.config.json` после сборки artifacts. Exit code `1` должен блокировать pipeline; invalid config и IO errors возвращают отдельные коды `2` и `3`.
