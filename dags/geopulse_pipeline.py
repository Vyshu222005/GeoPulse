"""GeoPulse orchestration DAG for local Airflow."""

from datetime import datetime, timedelta
import os
from pathlib import Path
import subprocess
import sys

from airflow import DAG
from airflow.operators.python import PythonOperator
from dotenv import dotenv_values


PROJECT_ROOT = Path(__file__).resolve().parents[1]


def run_command(command, cwd=None, environment=None):
    env = os.environ.copy()
    env.update(dotenv_values(PROJECT_ROOT / ".env") or {})
    if environment:
        env.update(environment)
    result = subprocess.run(
        [str(part) for part in command],
        cwd=cwd or PROJECT_ROOT,
        env=env,
        check=False,
    )
    if result.returncode:
        raise RuntimeError(
            f"Task failed with exit code {result.returncode}: "
            f"{' '.join(str(part) for part in command)}"
        )


def generate_pings():
    run_command([
        sys.executable,
        PROJECT_ROOT / "data_generation" / "generate_pings.py",
        "--devices", "20000",
        "--days", "7",
        "--seed", "42",
        "--out", PROJECT_ROOT / "data" / "pings.csv",
    ])


def validate_pings():
    run_command([
        sys.executable,
        PROJECT_ROOT / "data_generation" / "validate_pings.py",
    ])


def make_catchments():
    run_command([
        sys.executable,
        PROJECT_ROOT / "spatial" / "make_catchments.py",
    ])


def load_snowflake():
    run_command([
        sys.executable,
        PROJECT_ROOT / "snowflake" / "load_data.py",
    ])


def load_catchments():
    run_command([
        sys.executable,
        PROJECT_ROOT / "snowflake" / "load_catchments.py",
    ])


def dbt_command(action):
    dbt_executable = PROJECT_ROOT / ".venv-dbt" / "Scripts" / "dbt.exe"
    if not dbt_executable.exists():
        dbt_executable = PROJECT_ROOT / ".venv-dbt" / "bin" / "dbt"
    run_command([
        dbt_executable,
        action,
        "--profiles-dir",
        ".",
    ], cwd=PROJECT_ROOT / "dbt_geopulse")


def dbt_run():
    dbt_command("run")


def dbt_test():
    dbt_command("test")


def build_dashboard_data():
    run_command([
        sys.executable,
        PROJECT_ROOT / "dashboard" / "build_data.py",
    ])


def build_dashboard():
    npm = "npm.cmd" if os.name == "nt" else "npm"
    run_command(
        [npm, "run", "build"],
        cwd=PROJECT_ROOT / "dashboard",
    )


default_args = {
    "owner": "geopulse",
    "depends_on_past": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=5),
}

with DAG(
    dag_id="geopulse_pipeline",
    description="Generate, validate, load, model, and build the GeoPulse project",
    default_args=default_args,
    start_date=datetime(2026, 12, 7),
    schedule="@daily",
    catchup=False,
    tags=["geopulse", "retail", "mobility"],
) as dag:
    generate = PythonOperator(
        task_id="generate_synthetic_pings",
        python_callable=generate_pings,
    )
    validate = PythonOperator(
        task_id="validate_synthetic_pings",
        python_callable=validate_pings,
    )
    catchments = PythonOperator(
        task_id="create_store_catchments",
        python_callable=make_catchments,
    )
    load_raw = PythonOperator(
        task_id="load_snowflake_raw_tables",
        python_callable=load_snowflake,
    )
    load_polygon = PythonOperator(
        task_id="load_store_catchments",
        python_callable=load_catchments,
    )
    run_dbt = PythonOperator(
        task_id="run_dbt_models",
        python_callable=dbt_run,
    )
    test_dbt = PythonOperator(
        task_id="test_dbt_models",
        python_callable=dbt_test,
    )
    aggregate_dashboard = PythonOperator(
        task_id="aggregate_dashboard_data",
        python_callable=build_dashboard_data,
    )
    build_ui = PythonOperator(
        task_id="build_dashboard",
        python_callable=build_dashboard,
    )

    generate >> validate >> catchments
    catchments >> load_raw >> load_polygon
    load_polygon >> run_dbt >> test_dbt
    test_dbt >> aggregate_dashboard >> build_ui
