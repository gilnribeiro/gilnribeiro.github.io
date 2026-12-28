# João Gil Ribeiro

Static portfolio for [gilnribeiro.github.io](https://gilnribeiro.github.io/).

## Preview locally

```bash
npm install
npm run dev
```

Production check:

```bash
npm run typecheck
npm run build
npm run preview
```

## Deployment

The GitHub Pages workflow in `.github/workflows/pages.yml` builds and publishes the site from `dist/` whenever changes are pushed to `main`. It can also be run manually on `main`. In the repository settings, set **Pages → Source** to **GitHub Actions**. Merging into `main` publishes the portfolio and requires approval.
