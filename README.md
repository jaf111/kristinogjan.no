# kristinogjan.no

Bryllupssiden til Kristin og Jan. Ren HTML og CSS uten byggesteg.

## Struktur

- `site/`: alt som publiseres
- `scripts/check_site.py`: kontrollerer at lokale lenker og filer finnes
- `.github/workflows/deploy.yml`: publiserer `site/` til GitHub Pages ved push til `main`

## Slik publiserer du

Push til `main`. Pipelinen kontrollerer siden, publiserer den og røyktester den publiserte adressen.

## Se siden lokalt

Kjør kommandoen under og åpne http://localhost:4173/. Den krever bare Windows PowerShell.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1
```

## Engangsoppsett

1. I repoet på GitHub: Settings → Pages → Source: **GitHub Actions**.
2. Samme sted: Custom domain: `kristinogjan.no`. Kryss av for Enforce HTTPS når sertifikatet er klart.
3. DNS hos Domeneshop:

| Type | Navn | Verdi |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | `<github-brukernavn>.github.io` |
