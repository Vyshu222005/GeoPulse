# Day 25: Final Review and Demo Guide

## Project summary

GeoPulse is a synthetic retail-mobility analytics project for Bengaluru. It combines Python,
Snowflake, Apache Spark and Sedona, dbt, Apache Airflow, React, Leaflet, H3, and Deck.gl.
The project demonstrates how GPS ping data can be prepared, spatially analyzed, modeled,
orchestrated, and presented in a dashboard.

## Demonstration order

1. Explain the retail-location problem and the synthetic dataset.
2. Show the overview page and store catchments.
3. Explain weekday and weekend hourly visitor profiles.
4. Open audience overlap and describe shared-device analysis.
5. Open the new-site shortlist and explain the transparent opportunity score.
6. Open the H3 3D view and describe the spatial density visualization.
7. Show the Airflow DAG and explain the automated task sequence.
8. Mention dbt tests and local verification results.
9. State the project limitations clearly.

## Verified project results

- Synthetic dataset: 7,628,295 raw pings and 20,000 devices.
- Clean dbt staging dataset: 7,623,252 rows.
- Store visits: 273,196 ping-to-store visits.
- Hourly visit grid: 1,680 rows.
- Hourly profile grid: 480 rows.
- Audience-overlap pairs: 45.
- Candidate locations: 5.
- H3 cells: 1,045 populated resolution-8 cells.
- dbt quality tests: 30 documented passing tests.
- Dashboard analytics tests: 4 passing tests.
- React production build: successful.

## Important limitations

- All devices, locations, and activity are synthetic.
- Proximity inside a 500 m catchment is not proof of a store visit or purchase.
- Shared-audience overlap is not causal cannibalization.
- Candidate scores are screening estimates, not revenue forecasts.
- H3 density represents ping volume, not sales or real customer behavior.
- Snowflake loading and the full Airflow task run require valid credentials and infrastructure.

## Short review script

"GeoPulse demonstrates an end-to-end retail mobility analytics workflow. Synthetic Bengaluru
GPS pings are cleaned and stored in Snowflake, spatial joins and dbt models produce store
footfall and audience metrics, Airflow orchestrates the workflow, and React presents the
results through maps, charts, candidate screening, and a 3D H3 density view. The project
has 30 documented dbt checks and 4 dashboard analytics tests. The strongest result is the
complete, repeatable pipeline. Because the data is synthetic, the overlaps and candidate
scores are analytical demonstrations rather than real commercial recommendations."

## Pre-demo commands

```powershell
python verify_project.py
python dashboard\build_data.py
npm.cmd --prefix dashboard run dev
```

Open `http://127.0.0.1:5173/` and keep this final review guide open for reference.
