#!/bin/bash
# Metal Style Generator — встановлення панелі для Adobe Illustrator (macOS).
# Запуск:  bash panel/install.sh        Видалення:  bash panel/install.sh --uninstall
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/com.metalstylegenerator.panel"

if [ "$1" = "--uninstall" ]; then
    rm -rf "$DEST"
    echo "Панель видалено. Перезапустіть Illustrator."
    exit 0
fi

if [ ! -f "$ROOT/Metal_Style_Generator.jsx" ]; then
    echo "Не знайдено Metal_Style_Generator.jsx поруч із папкою panel/." >&2
    exit 1
fi

rm -rf "$DEST"
mkdir -p "$DEST"
cp -R "$HERE/CSXS" "$HERE/css" "$HERE/js" "$HERE/jsx" "$HERE/icons" "$HERE/index.html" "$DEST/"
cp "$ROOT/Metal_Style_Generator.jsx" "$DEST/jsx/Metal_Style_Generator.jsx"

# Дозвіл на непідписані розширення (режим розробника CEP).
for v in 9 10 11 12 13; do
    defaults write "com.adobe.CSXS.$v" PlayerDebugMode 1
done

echo "Готово: $DEST"
echo "Перезапустіть Illustrator і відкрийте: Window → Extensions → Metal Style Generator"
