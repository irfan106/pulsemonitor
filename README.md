# PulseMonitor

A monitoring dashboard for metrics, logs and alerts. Spot a spike on a chart, click it to read the logs from that moment, then track the incident until it is resolved.

**[Open the live demo](https://pulsemonitor-app.netlify.app)**

![Metrics page with four charts sharing one crosshair, an alert threshold and an incident marker](docs/screenshots/metrics.png)

PulseMonitor runs entirely in the browser. Its data is simulated, so there is no backend, account or API key to set up.

## Contents

- [Features](#features)
- [Run it locally](#run-it-locally)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Deployment](#deployment)

## Features

### Metrics

- CPU, memory, network and disk charts for the last 5 minutes to 6 hours
- One crosshair across all four charts, with exact values above each chart
- Alert thresholds and past incidents drawn on the charts
- Click any point to open the logs from that moment
- Hide lines, expand a chart, or mark points near peak (within 10% of a line's highest value)
- Summary table with current, lowest, average, 95th percentile and highest values
- Auto refresh, manual refresh, and export to CSV or JSON

### Logs

![Logs page with a volume chart, level filters and a live list of log lines](docs/screenshots/logs.png)

- Live stream that keeps the lines arriving while it is paused
- Volume chart that shows when errors and warnings happened; click a bar to scroll there
- Search with highlighted matches, and `-word` to leave lines out
- Level filters with counts
- Older lines load as you scroll up
- Expand a line to read a full stack trace, copy it, or see the lines around it
- Export the filtered lines to CSV or JSON

Opening logs from a chart or an incident shows the lines around that moment, with the closest one marked:

![Logs page showing the lines around a chosen moment](docs/screenshots/logs-at-a-moment.png)

### Alerts

![Alerts page with open incidents, incident details and alert rules](docs/screenshots/alerts.png)

- Create, edit, switch off and delete threshold rules, with undo for deletes
- Incidents move from open to acknowledged to resolved, and can be reopened
- Timeline, notes and a link to the matching logs for each incident
- Acknowledge every open incident at once

### Getting around

![Jump menu listing pages, saved views and projects](docs/screenshots/jump-menu.png)

- The jump menu reaches any page, project, workspace, time range or saved view
- Saved views keep a page together with its filters
- Every filter is in the URL, so a copied link opens the same view

| Shortcut | Action |
| --- | --- |
| `Ctrl K` or `Cmd K` | Open the jump menu |
| `/` | Search logs, on the Logs page |
| `Esc` | Close a dialog |

### On a phone

| Metrics | Logs | Alerts |
| --- | --- | --- |
| <img src="docs/screenshots/mobile-metrics.png" alt="Metrics page on a phone" width="240"> | <img src="docs/screenshots/mobile-logs.png" alt="Logs page on a phone" width="240"> | <img src="docs/screenshots/mobile-alerts.png" alt="Alerts page on a phone" width="240"> |

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/irfan106/pulsemonitor.git
cd pulsemonitor
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Check the code with ESLint |

## How it works

**Built with** React 18, React Router 6, Chart.js, Tailwind CSS and Vite.

### The URL holds the shared state

Pages read their filters from query parameters instead of a global store.

| Parameter | Meaning | Example |
| --- | --- | --- |
| `project` | Selected project | `payments-api` |
| `workspace` | Selected workspace | `staging` |
| `range` | Time range in seconds | `3600` |
| `refresh` | Metrics refresh interval in milliseconds, `0` for off | `10000` |
| `focusTs` | Moment to show in the logs, as a millisecond timestamp | `1798175430000` |
| `q` | Log search text | `timeout -cart` |
| `level` | Log levels to show, separated by commas | `error,warn` |
| `auth` | `off` shows the signed-out screen (demo only) | `off` |

### Simulated data is repeatable

`src/api/api-mimic.js` works out every value from the timestamp, project and workspace. The same moment always returns the same data, so charts slide forward on refresh and a chart point always leads to the same log lines. Errors become more likely when CPU use is high.

To use real data, replace the methods in that file and keep their return shapes.

### What is stored

Rules, incidents and saved views are kept in the browser's `localStorage` and stay in sync between tabs. Clearing site data removes them.

### Limits

- Alert rules are checked only while the Metrics page is open.
- Signing in and out is a demo and does not protect anything.

## Project structure

```text
src/
  api/api-mimic.js    simulated metrics and logs
  components/
    alerts/           incidents, incident details, rules
    logs/             log list, volume chart
    metrics/          charts, summary table
    shell/            sidebar, jump menu, saved views
    ui/               shared controls
  constants/          projects, time ranges, chart settings
  hooks/              URL state, stored state, log stream
  utils/              formatting, export, alert checks, chart plugins
```

Interface colors are set in `tailwind.config.js` and chart colors in `src/constants/metrics.js`.

## Deployment

The live demo is hosted on Netlify. `netlify.toml` sets the build command and output folder, and `public/_redirects` lets links such as `/logs` open directly.

GitHub Actions runs lint and a production build on every pull request and every push to `main`.
