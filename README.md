# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Nouveautés v0.1.1
- Bottom bar mobile alignée sur le client (Floating Pill Nav) et page dédiée **Profil Admin** (`/profil`) avec historique des connexions.
- Suppression de l'écran de chargement bloquant (cache `sessionStorage` stale-while-revalidate).
- Refonte UI complète des pages **Signalements** (motifs structurés + motifs rapides) et **Journal d'audit**.
- Graphe d'évolution du trafic par boutique (`7j / 14j / 30j`) sur le tableau de bord.
- Messagerie commerçants (`/messages`) avec envoi d'**Annonce groupée** à tous les vendeurs.
