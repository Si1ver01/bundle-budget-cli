# Архитектура

Pure `core` измеряет и оценивает budgets. `io` отвечает за config и discovery. Только `cli.ts` читает process arguments и сопоставляет result с exit code. Reports не раскрывают содержимое artifacts.
