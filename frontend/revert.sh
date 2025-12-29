#!/bin/bash
# Quick revert script for cyberpunk design

echo "Reverting to original design..."

cd "$(dirname "$0")/src/app"

# Restore CSS
if [ -f "globals.css.backup" ]; then
    cp globals.css.backup globals.css
    echo "✓ Restored globals.css"
else
    echo "✗ Backup file not found: globals.css.backup"
fi

echo ""
echo "Next steps:"
echo "1. Remove 'import { initCyberAnimations } from \"./animations\";' from page.tsx"
echo "2. Remove 'initCyberAnimations();' call from useEffect"
echo "3. Restore original class names in page.tsx (see REVERT_INSTRUCTIONS.md)"
echo ""
echo "Done! Check REVERT_INSTRUCTIONS.md for full revert guide."




