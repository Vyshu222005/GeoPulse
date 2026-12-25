# GeoPulse

### Geospatial retail intelligence, from raw mobility data to an interactive decision dashboard

GeoPulse is a data engineering and analytics portfolio project that turns synthetic Bengaluru
mobility data into practical retail-location insights. It combines geospatial storage,
distributed spatial processing, analytics engineering, workflow orchestration, and a polished
React dashboard.

The project answers three practical questions:

- Where do visitors concentrate around existing stores?
- Which store audiences overlap?
- Which candidate areas deserve further consideration for a new store?

> **Project status:** The complete local workflow, dashboard, analytics tests, and verification
> scripts are implemented. Live Snowflake execution requires an active account and warehouse.

---

## Why GeoPulse

GeoPulse is designed to demonstrate how a geospatial analytics project moves from raw location
data to an explainable decision-support experience.

- Processes millions of synthetic GPS pings with reproducible Python workflows.
- Uses Snowflake `GEOGRAPHY` columns and spatial distance/catchment logic.
- Applies Apache Spark and Apache Sedona for distributed spatial joins.
- Builds tested dbt staging, hourly, overlap, and mart models.
- Coordinates pipeline stages with an Apache Airflow DAG.
- Presents results through a responsive, portfolio-ready React dashboard.
- Separates observed activity from assumptions through clear synthetic-data and methodology labels.

---

## Dashboard experience

The dashboard uses a distinctive dark emerald and gold visual system, clear KPI hierarchy,
responsive layouts, and explicit synthetic-data status. It includes:

| View | What it demonstrates |
|---|---|
| **City overview** | Store catchments, visitor reach, hourly profiles, and a detailed MG Road profile dialog |
| **Audience overlap** | Shared-device counts and overlap ratios across 45 existing store pairs |
| **New-site shortlist** | Five candidate areas ranked by observed activity and incumbent coverage |
| **3D H3 map** | Resolution-8 hexagon density with an adjustable elevation scale |

The interface is built for portfolio presentation, but the underlying analytics remain transparent:

- A 500 m ping is proximity evidence, not proof of a store entry or purchase.
- Shared devices indicate audience overlap, not causal sales cannibalization.
- Candidate scores are relative screening estimates, not revenue forecasts.
- H3 height represents ping density, not sales.

---

## Dataset and verified results

The generated dataset represents seven days of activity from 20,000 synthetic devices around
10 Bengaluru stores. It contains no real customer or device location history.

| Measure | Result |
|---|---:|
| Raw GPS pings | 7,628,295 |
| Clean pings after dbt staging | 7,623,252 |
| Store catchment visits | 273,196 |
| Store / date / hour records | 1,680 |
| Existing stores | 10 |
| Pairwise audience comparisons | 45 |
| Candidate locations | 5 |
| Populated H3 resolution-8 cells | 1,045 |
| dbt data-quality tests | 30 passing |
| Dashboard analytics tests | 4 passing |

A one-million-ping Apache Sedona spatial join was also tested. It completed in approximately
33 seconds and returned 37,355 ping/store pairs.

---

## Architecture

```text
Python synthetic-data generation
        │
        ▼
CSV validation + store catchment preparation
        │
        ▼
Snowflake raw geographic tables
        │
        ▼
Apache Spark + Apache Sedona spatial joins
        │
        ▼
dbt staging, hourly, overlap, and quality models
        │
        ▼
Python dashboard aggregation + H3 indexing
        │
        ▼
React dashboard
├── Leaflet maps and Recharts visualizations
└── Deck.gl 3D H3 density view

Apache Airflow coordinates the pipeline stages.
```

---

## Technology

| Area | Technologies |
|---|---|
| Data generation and aggregation | Python, NumPy, pandas |
| Geospatial storage | Snowflake `GEOGRAPHY` |
| Distributed spatial processing | Apache Spark, Apache Sedona |
| Transformation and testing | dbt |
| Workflow orchestration | Apache Airflow |
| Dashboard | React 19, Vite |
| Charts and maps | Recharts, Leaflet, H3, Deck.gl |

---

## Run the dashboard locally

### Requirements

- Windows PowerShell
- Python 3
- Node.js and npm
- Internet access for map tiles and remote fonts

### Start

From the repository root:

```powershell
.\start_dashboard.ps1
```

The launcher:

1. Finds or prepares a compatible Python environment.
2. Rebuilds the dashboard dataset.
3. Installs dashboard dependencies when needed.
4. Starts the Vite development server.

Open:

```text
http://127.0.0.1:5173/
```

If PowerShell blocks the launcher:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\start_dashboard.ps1
```

Stop the server with `Ctrl + C`.

---

## Project verification

Run the complete local verifier from the repository root:

```powershell
python verify_project.py
```

This checks required files, dashboard data integrity, Python syntax, dashboard analytics tests,
and a production dashboard build.

Run only the dashboard analytics tests:

```powershell
npm.cmd --prefix dashboard test
```

Build the dashboard for production:

```powershell
npm.cmd --prefix dashboard run build
```

---

## Snowflake and Airflow status

The repository contains:

- Snowflake setup and table creation scripts.
- Raw-data loading and connectivity checks.
- dbt sources, models, and quality tests.
- Apache Airflow DAG definitions.
- Spark and Sedona spatial-processing scripts.

A live Snowflake run requires valid credentials in a local `.env` file and an active warehouse.
The previously used free trial expired, so the live warehouse pipeline has not been verified
against an active account.

Setup references:

- [Airflow setup](./docs/day22_airflow_setup.md)
- [Snowflake, Spark, and Sedona setup](./docs/week2_spark_setup.md)
- [Integration verification](./docs/day24_integration_testing.md)

---

## Repository guide

| Path | Purpose |
|---|---|
| `data_generation/` | Generate and validate synthetic pings |
| `snowflake/` | Create tables, load data, and check Snowflake connectivity |
| `spatial/` | Build and inspect store catchment polygons |
| `spark/` | Apache Sedona spatial join and smoke tests |
| `dbt_geopulse/` | dbt sources, models, and data-quality tests |
| `dags/` | Apache Airflow pipeline definition |
| `dashboard/` | React application, analytics builder, and test suite |
| `docs/` | Architecture, setup guides, methods, and presentation notes |
| `verify_project.py` | One-command local verification |
| `start_dashboard.ps1` | Windows dashboard launcher |

---

## Documentation

- [Architecture and data flow](./docs/day29_architecture.md)
- [Audience overlap and candidate scoring](./docs/week3_cannibalization_method.md)
- [Dashboard demo guide](./docs/day26_demo_launcher.md)
- [Final review presentation](./docs/day25_final_review.md)
- [Project status and Snowflake prerequisite](./docs/day30_final_closeout.md)

---

## Security

Keep Snowflake credentials in a local `.env` file. Never commit passwords, private keys,
account secrets, or credentials shared in screenshots or messages. Rotate a credential if it
has been exposed.
