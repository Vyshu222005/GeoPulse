# Day 22: Apache Airflow pipeline setup

Day 22 introduces orchestration for the GeoPulse workflow. The pipeline is defined in
`dags/geopulse_pipeline.py` and runs these steps in order:

1. Generate seven days of synthetic GPS pings.
2. Validate the ping format, bounds, rush-hour pattern, and store activity.
3. Create 500 m store catchment polygons.
4. Load raw pings and store locations into Snowflake.
5. Load catchment polygons into Snowflake.
6. Run all dbt models.
7. Run all dbt tests.
8. Aggregate local dashboard data.
9. Build the React dashboard.

## Setup

Create an isolated Airflow environment from the repository root:

```powershell
python -m venv .venv-airflow
.venv-airflow\Scripts\python -m pip install -r requirements-airflow.txt
```

Set a local Airflow directory and start Airflow:

```powershell
$env:AIRFLOW_HOME = "$PWD\.airflow"
$env:AIRFLOW__CORE__DAGS_FOLDER = "$PWD\dags"
$env:AIRFLOW__CORE__LOAD_EXAMPLES = "False"
.venv-airflow\Scripts\airflow standalone
```

Open `http://localhost:8080`. Enable the `geopulse_pipeline` DAG, then run it manually
for the first verification. The first run can take several minutes because it regenerates
and uploads the full synthetic dataset.

Keep Snowflake credentials in `.env`; they are not stored in the DAG or committed to Git.

Verified locally:

- Apache Airflow 2.10.5 installed in `.venv-airflow`.
- The local metadata database initialized successfully.
- `geopulse_pipeline` is discovered and registered by `airflow dags list`.

## Test the DAG without running Snowflake

Airflow still needs to be installed, but DAG parsing can be checked with:

```powershell
$env:AIRFLOW_HOME = "$PWD\.airflow"
$env:AIRFLOW__CORE__DAGS_FOLDER = "$PWD\dags"
$env:AIRFLOW__CORE__LOAD_EXAMPLES = "False"
.venv-airflow\Scripts\airflow dags list
.venv-airflow\Scripts\airflow dags test geopulse_pipeline 2026-12-09
```
