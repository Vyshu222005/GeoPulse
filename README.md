# GeoPulse

### Geospatial analytics for retail location intelligence

GeoPulse is an end-to-end data engineering and analytics portfolio project. It transforms
**synthetic Bengaluru mobility data** into store-footfall profiles, shared-audience analysis,
and a shortlist of potential retail locations—then presents the results in an interactive
dashboard.

**Focus areas:** geospatial analytics · data engineering · analytics engineering · interactive visualization

> **Implementation status:** Local data processing, dashboard, orchestration code, and
> verification are implemented. Executing dbt and Airflow against Snowflake requires an
> active Snowflake account and warehouse.

---

## What the project demonstrates

- Processing millions of location pings with a reproducible data workflow.
- Applying geographic catchments and spatial joins to retail site analysis.
- Building tested analytical models with dbt.
- Comparing store audiences and screening potential locations with transparent metrics.
- Communicating spatial insights through interactive 2D and 3D maps.
- Orchestrating pipeline steps with an Apache Airflow DAG.

## Explore the dashboard

| Dashboard view | Insight |
|---|---|
| **City overview** | Store catchments, visitor reach, and weekday/weekend hourly patterns |
| **Audience overlap** | Shared-device audience counts across all existing store pairs |
| **New-site shortlist** | Five candidate areas ranked by observed activity and incumbent coverage |
| **3D H3 map** | Ping density aggregated to resolution-8 hexagons |

### Run locally on Windows

From the repository root in PowerShell:

```powershell
.\start_dashboard.ps1
```

If script execution is blocked, allow it for the current terminal session and run again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\start_dashboard.ps1
```

The launcher finds or prepares a Python environment, rebuilds the dashboard dataset, installs
the dashboard dependencies when needed, and opens **http://127.0.0.1:5173/**. The first run
processes the full CSV and may take a few minutes. Map tiles and remote fonts require internet
access.

## Dataset and results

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

Apache Sedona's spatial join was also tested on a one-million-ping sample: it completed in
approximately 33 seconds and returned 37,355 ping/store pairs.

## Architecture

```text
Python synthetic data
        │
        ├── CSV validation and store catchment generation
        ▼
Snowflake raw geographic tables
        │
        ├── Spark + Apache Sedona spatial joins
        ▼
dbt staging, hourly, overlap, and quality models
        │
        ├── Python dashboard aggregation + H3 indexing
        ▼
React dashboard ── Leaflet maps and charts
                 └─ Deck.gl 3D H3 density view

Apache Airflow DAG coordinates the pipeline tasks.
```

## Technology

| Area | Tools |
|---|---|
| Data generation and aggregation | Python, NumPy, pandas |
| Geospatial storage | Snowflake GEOGRAPHY |
| Distributed spatial processing | Apache Spark, Apache Sedona |
| Transformation and testing | dbt |
| Workflow orchestration | Apache Airflow |
| Dashboard | React, Vite, Recharts |
| Maps and spatial visualization | Leaflet, H3, Deck.gl |

## Run verification

From the repository root:

```powershell
python verify_project.py
```

This checks required files, dashboard data integrity, Python syntax, the four dashboard
analytics tests, and a production dashboard build. To skip the build:

```powershell
python verify_project.py --skip-build
```

The dashboard tests can also be run directly:

```powershell
npm.cmd --prefix dashboard test
```

## Snowflake and Airflow

The repository includes Snowflake loading scripts, dbt models, and the `geopulse_pipeline`
Airflow DAG. A live Snowflake run needs valid credentials in a local `.env` file and an active
warehouse. The previously used free trial expired, so the live warehouse pipeline has not been
verified against an active account.

Setup and run instructions:

- [Airflow setup](./docs/day22_airflow_setup.md)
- [Snowflake, Spark, and Sedona setup](./docs/week2_spark_setup.md)
- [Integration verification](./docs/day24_integration_testing.md)

## Analytical assumptions and limitations

- All device activity and locations are synthetic.
- A ping within 500 metres is a proximity measure, not proof of store entry or purchase.
- Shared devices indicate audience overlap; they do not prove causal sales cannibalization.
- Candidate scores are relative screening estimates, not revenue or site-success forecasts.
- H3 hexagon height represents ping density, not sales.

## Repository guide

| Path | Purpose |
|---|---|
| `data_generation/` | Generate and validate synthetic pings |
| `snowflake/` | Create tables, load data, and check Snowflake connectivity |
| `spatial/` | Build and inspect store catchment polygons |
| `spark/` | Apache Sedona spatial join and smoke tests |
| `dbt_geopulse/` | dbt sources, models, and data-quality tests |
| `dags/` | Airflow pipeline definition |
| `dashboard/` | React application, analytics builder, and test suite |
| `docs/` | Methods, setup guides, architecture, and presentation notes |
| `verify_project.py` | One-command local verification |
| `start_dashboard.ps1` | Windows dashboard launcher |

## Documentation

- [Architecture and data flow](./docs/day29_architecture.md)
- [Audience overlap and candidate scoring](./docs/week3_cannibalization_method.md)
- [Dashboard demo guide](./docs/day26_demo_launcher.md)
- [Final review presentation](./docs/day25_final_review.md)
- [Project status and Snowflake prerequisite](./docs/day30_final_closeout.md)

## Security

Keep Snowflake credentials in `.env`. Never commit credentials, private keys, or account
secrets. Rotate any credential that has been shared or exposed.
