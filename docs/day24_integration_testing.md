# Day 24: Integration and verification

Day 24 adds a repeatable local verification step for the completed GeoPulse pipeline.

The verifier checks:

- Required DAG, dashboard, dbt, test, and generated-data files exist.
- The dashboard JSON contains 10 stores and 45 store pairs.
- Five candidate locations are present.
- H3 resolution-8 data contains populated hexagons.
- Python DAG and dashboard builder syntax compiles.
- The four dashboard analytics tests pass.
- The React dashboard production build succeeds.

## Run verification

From the repository root:

```powershell
python verify_project.py
```

To run the faster checks without rebuilding the React bundle:

```powershell
python verify_project.py --skip-build
```

The full build can take one minute or more. Snowflake credentials and a running warehouse
are not required for this local verification script.
