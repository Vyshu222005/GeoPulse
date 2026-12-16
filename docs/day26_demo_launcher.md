# Day 26: Final Demo Launcher

Day 26 provides a simple Windows launcher for the GeoPulse dashboard.

## Start the dashboard

From the repository root:

```powershell
.\start_dashboard.ps1
```

The script:

1. Finds a Python interpreter with NumPy, pandas, and H3, or creates `.venv-dashboard`.
2. Regenerates dashboard JSON from the full synthetic ping CSV.
3. Installs npm dependencies only when `dashboard\node_modules` is missing.
4. Starts the Vite server.
5. Opens `http://127.0.0.1:5173/` in the default browser.

If PowerShell blocks local scripts, enable execution for the current process only:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\start_dashboard.ps1
```

To start the server without opening a browser:

```powershell
.\start_dashboard.ps1 -NoOpen
```

Stop the server with `Ctrl+C`.

## Demo flow

Use the following order for the final review:

1. Overview
2. Audience overlap
3. New-site shortlist
4. 3D H3 density map

Keep the synthetic-data limitation visible in the presentation: the dashboard demonstrates
an analytics workflow and must not be presented as real customer behavior or a sales forecast.
