# Day 28: Final Handoff Checklist

## Before the review

1. Start from the repository root.
2. Run `python verify_project.py`.
3. Run `.\start_dashboard.ps1`.
4. Open `http://127.0.0.1:5173/`.
5. Confirm the overview, audience overlap, candidate shortlist, and 3D H3 map.
6. Keep the synthetic-data limitation visible during the presentation.

## Review talking points

- Snowflake stores raw and catchment data.
- Spark and Sedona perform distributed spatial joins.
- dbt cleans data and creates the analytical models.
- Airflow orchestrates the full pipeline.
- React and Deck.gl present the final insights.
- The overlap and candidate scores are analytical proxies, not sales forecasts.

## Before a live Snowflake demonstration

- Confirm `.env` contains the real Snowflake account and credentials.
- Confirm `GEOPULSE_WH` is available.
- Confirm the database and schemas exist.
- Run the dbt debug command.
- Run the dbt models and tests.
- Run one Airflow DAG test against the live warehouse.

## Before GitHub submission

- Review `git status`.
- Stage the intended files.
- Commit with a descriptive message.
- Push the `main` branch.
- Confirm that `.env`, virtual environments, dashboard build output, and logs are not committed.

## Sensitive files

Do not commit `.env`, passwords, Snowflake credentials, local databases, or virtual environments.
The repository ignore rules already exclude `.env`, `.venv*`, `.airflow`, dbt logs, dbt targets,
and dashboard build output.
