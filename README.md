# Retainly

Landing page for Retainly — a subscription leak detector built on Gmail.

## Run locally

```
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Structure

```
Retainly/
├── index.html          Vite entry HTML
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx         React root
    ├── App.jsx          Renders the Home page
    ├── pages/
    │   └── Home.jsx      The landing page (nav, hero, features, footer)
    └── styles/
        └── global.css    All page styling
```
