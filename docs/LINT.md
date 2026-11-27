# Linting

`npm run lint` = TypeScript check + [oxlint](https://oxc.rs) (ESLint-compatible rules incl. `react-hooks`).

- Why oxlint instead of ESLint + typescript-eslint: the project uses TypeScript 7 (native), which typescript-eslint does not support (it requires TypeScript < 6.1). oxlint parses TS/TSX itself, is one dev dependency and needs no TypeScript API.
- Pinned to 1.90.0: 1.94 / 1.95 hang on `src/App.tsx` (rule bug).
- Errors fail CI: `correctness` rules and `react-hooks/rules-of-hooks`.
- Warnings only: `no-unused-vars`, `react-hooks/exhaustive-deps` and the React-Compiler rules (`react/immutability`, `refs`, `set-state-in-effect`, `globals`, `purity`). The app does not use the React Compiler; the flagged patterns (latest-value refs for timers, resetting form state in an effect, module-level timer handles) are intentional.
