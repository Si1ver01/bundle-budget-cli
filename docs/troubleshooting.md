# Устранение проблем

Проверьте `root`, include patterns и наличие artifacts. Для повторяемых результатов закрепите Node.js `24.18.0` и явно задайте `mode`. Ошибка `PATH_TRAVERSAL` означает, что путь или symlink target выходит за пределы root.
