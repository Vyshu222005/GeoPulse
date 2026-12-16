# Day 29: Architecture and Data Flow

## System overview

GeoPulse follows a staged mobility-analytics pipeline:

```text
Synthetic ping generator
        |
        v
CSV data files
        |
        +-----------------------------+
        v                             v
Snowflake raw tables          Store catchment files
        |                             |
        v                             v
Spark / Sedona spatial join  Snowflake catchments
        |                             |
        +-------------+---------------+
                      v
                dbt models
                      |
          +-----------+-----------+
          v                       v
Store/hour marts          Cannibalization mart
          |                       |
          +-----------+-----------+
                      v
          Dashboard data builder
                      |
                      v
React dashboard + H3 3D map

Apache Airflow orchestrates the complete workflow from generation to dashboard build.
```

## Data flow

1. Python generates anonymized synthetic device pings.
2. Python validates file structure, city bounds, and rush-hour patterns.
3. Store catchment polygons are created as 500 m WKT areas.
4. Snowflake loads ping and store tables.
5. Spark and Sedona test the distributed spatial join.
6. dbt removes duplicate pings and builds visit, hourly, profile, and overlap models.
7. The dashboard builder streams the full ping CSV and creates aggregate JSON.
8. React presents overview, overlap, candidate, and 3D H3 views.

## Components

| Component | Responsibility |
|---|---|
| Python | Synthetic data generation and local aggregation |
| Snowflake | Raw storage and geography data |
| Spark/Sedona | Distributed spatial joins |
| dbt | Cleaning, modelling, and data-quality tests |
| Airflow | Scheduled and repeatable orchestration |
| React/Leaflet | Interactive 2D dashboard |
| H3/Deck.gl | Extruded 3D spatial-density visualization |

## Interpretation boundary

The architecture demonstrates an end-to-end analytics workflow. It does not establish real
customer behavior, store causality, or sales forecasts because every source location and
activity record is synthetic.
