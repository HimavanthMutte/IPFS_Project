# Revert to Original Design

If you want to revert back to the original design, follow these steps:

## Quick Revert

1. **Restore the CSS file:**
   ```bash
   cd frontend/src/app
   cp globals.css.backup globals.css
   ```

2. **Remove cyberpunk animations:**
   - Delete or comment out the import in `page.tsx`:
     ```typescript
     // import { initCyberAnimations } from "./animations";
     ```
   - Remove the `initCyberAnimations()` call from the useEffect

3. **Restore original classes:**
   - The original classes used were: `glass`, `glow`, `rounded-2xl`, `accent-gradient`, etc.
   - You can find the original structure in `page.tsx` by checking git history or the backup

## Full Manual Revert

If you want to completely restore the original design:

1. **Restore CSS:**
   ```bash
   cp globals.css.backup globals.css
   ```

2. **Update page.tsx:**
   - Replace all `cyber-*` classes with original classes:
     - `cyber-container` → `glass rounded-3xl`
     - `cyber-button` → `rounded-2xl bg-indigo-600`
     - `cyber-input` → `rounded-xl bg-white/5`
     - `cyber-card` → `glass glow rounded-2xl`
     - Remove `cyber-title`, `cyber-divider`, `cyber-badge` classes
     - Restore original color classes (`text-slate-400`, `bg-white/10`, etc.)

3. **Remove animation imports:**
   - Remove `import { initCyberAnimations } from "./animations";`
   - Remove `initCyberAnimations();` call

4. **Restore fonts:**
   - The original used Geist fonts from `layout.tsx`
   - Cyberpunk uses Orbitron/Space Mono

## Files Changed

- `frontend/src/app/globals.css` - Main stylesheet (backup: `globals.css.backup`)
- `frontend/src/app/page.tsx` - Component with new classes
- `frontend/src/app/animations.ts` - New animation utilities
- `frontend/src/app/layout.tsx` - Font imports (may need restoration)

## Git Revert (if using version control)

```bash
git checkout HEAD -- frontend/src/app/globals.css
git checkout HEAD -- frontend/src/app/page.tsx
git checkout HEAD -- frontend/src/app/layout.tsx
rm frontend/src/app/animations.ts
```




