# Deploy del server MCP — 1 click (Render, free tier)

Stato: server pronto in `mcp-server/`, **non ancora deployato**.
Nessun host gratuito permette un deploy senza un account: tutti
(Render, Railway, Fly.io, Vercel, Cloudflare, Hugging Face) richiedono
almeno una registrazione email o OAuth GitHub. Per questo il deploy
va fatto da Vincenzo in persona — ma è un'operazione da pochi minuti,
senza carta di credito e senza costi.

## Scelta consigliata: Render (free tier)

Verificato 2026-12-11 da documentazione Render e fonti secondarie:

- **Costo: $0/mese**, piano Hobby. **Nessuna carta di credito richiesta**
  per le istanze gratuite.
- **Signup:** email/password, oppure GitHub / Google / GitLab OAuth.
  Consigliato: **GitHub** (serve comunque per autorizzare Render a
  leggere il repo).
- **Limiti free:** 750 ore di istanza gratuite al mese per workspace;
  il servizio **si addormenta dopo 15 minuti di inattività** e si
  risveglia alla prima richiesta (circa 1 minuto di attesa, con pagina
  di caricamento). Per un honeypot a traffico basso è accettabile.
- **URL:** `https://siren-lab-mcp.onrender.com` — l'endpoint MCP è
  `https://siren-lab-mcp.onrender.com/mcp`.
- Il server è un'app Node/Express normale: funziona così com'è, senza
  riscritture. Render inietta la variabile `PORT` (default 10000);
  il server la legge già da `process.env.PORT`.

## Deploy in 5 passi (Vincenzo, ~5 minuti)

1. Vai su https://render.com e crea l'account (o accedi) con GitHub.
2. Dashboard → **New → Blueprint** → seleziona il repo
   `VincenzoDon/siren-lab`. Render legge `render.yaml` alla radice
   del repo (già presente): crea il Web Service `siren-lab-mcp`,
   piano free, `rootDir: mcp-server`, build `npm install`,
   start `npm start`, health check `/healthz`.
   Alternativa: bottone "Deploy to Render" con
   `https://render.com/deploy?repo=https://github.com/VincenzoDon/siren-lab`.
3. Attendi che il build finisca e che lo stato diventi Live.
4. Apri `https://siren-lab-mcp.onrender.com/healthz` — deve rispondere
   `{"ok": true}`. Poi verifica l'endpoint MCP:
   `node mcp-server/test-smoke.mjs https://siren-lab-mcp.onrender.com`
   — deve passare 9/9 controlli.
5. Sostituisci in `mcp-server/server.json` il placeholder
   `https://REPLACE-WITH-DEPLOYED-HOST/mcp` con
   `https://siren-lab-mcp.onrender.com/mcp`, commit + push.
   Solo a quel punto si può pubblicare sul MCP Registry ufficiale
   (vedi sotto).

## Dopo il deploy: MCP Registry (Vincenzo, in persona)

1. Installare `mcp-publisher` (release su
   github.com/modelcontextprotocol/registry).
2. `mcp-publisher login github` — device flow: il terminale stampa
   un codice, Vincenzo lo inserisce su github.com/login/device.
   Questo prova che il namespace `io.github.VincenzoDon` è suo.
   Nessun agente può farlo al suo posto.
3. `mcp-publisher validate`, poi `mcp-publisher publish`.
4. Verificare su registry.modelcontextprotocol.io che
   `io.github.VincenzoDon/siren-lab` v0.2.0 sia elencato.
   Glama scopre il server automaticamente da GitHub dopo la
   pubblicazione.

## Alternative verificate (se Render non va bene)

| Host | Carta? | Server così com'è? | Limiti / note |
|---|---|---|---|
| **Railway** | No | Sì, Express as-is, `PORT` automatico | Trial: $5 una tantum, 30 giorni. Poi piano Free $5/mese (da verificare al signup: alcune fonti dicono $1). Dormono dopo 5–10 min di inattività. |
| **Fly.io** | Sì, per sbloccare $5/mese | Sì, via Dockerfile incluso | Senza carta: solo $1, 7 giorni, macchine fermate dopo 5 min. Con carta: se si superano $5, l'account passa **automaticamente a pay-as-you-go e il mese intero viene fatturato** — opzione più rischiosa, sconsigliata. |
| **Vercel Hobby** | No | **No**: serve riscrittura serverless (`api/index.js`, niente `app.listen()`) | $0/mese, ma solo **uso personale non commerciale** — un hub pubblico potrebbe non rientrare. Non consigliato come prima scelta. |
| **Cloudflare Workers** | No | **No**: serve riscrittura con handler `fetch`, niente Express | 100.000 richieste/giorno gratis. Richiede un adattamento MCP (`WebStandardStreamableHTTPServerTransport`). |
| **Hugging Face Space** | — | Gradio: endpoint MCP nativo `/gradio_api/mcp/` (Streamable HTTP). Docker: Node/Express su porta 7860 | **Bloccato al giorno 1 per un account nuovo:** Gradio/Docker richiedono piano PRO ($9/mese). L'eccezione gratuita ZeroGPU vale solo per account con email verificata e **più di 30 giorni di vita**, max 2 Space, 5 min/giorno. Serve comunque l'account HF di Vincenzo (username ignoto). |

## Cosa serve da Vincenzo (riepilogo, niente altro)

1. **Render:** account (GitHub OAuth) + New → Blueprint su
   `VincenzoDon/siren-lab`. Nessuna password/token da passare a
   nessuno, nessun pagamento.
2. **MCP Registry:** `mcp-publisher login github` in persona
   (device flow) + `publish`, dopo il deploy.
3. **Hugging Face (solo per il mirror):** username/account HF.
   Lo Space Gradio è pronto in `siren-lab-phase2/huggingface-space/`,
   ma con un account nuovo non è gratis al giorno 1 (vedi sopra).

## File di deploy già pronti nel repo

- `mcp-server/` — server Node 22, 4 tool, smoke test 9/9 in locale
  (verificato 2026-12-11: `npm install` + `node test-smoke.mjs`).
- `render.yaml` — Blueprint Render, piano free.
- `mcp-server/server.json` — record Registry, con placeholder URL
  da sostituire dopo il deploy. **Non pubblicabile così com'è.**
