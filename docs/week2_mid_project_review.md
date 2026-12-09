# GeoPulse Week 2 Mid-Project Review

Date: 23 November 2026

## Completed through Day 14

### Data pipeline
- Generated 7,628,295 synthetic GPS pings for 20,000 devices.
- Loaded raw ping and store data into Snowflake.
- Removed 5,043 duplicate ping rows in dbt staging.
- Built 500 m catchment polygons for all 10 stores.
- Verified Apache Spark 3.5.3 and Apache Sedona 1.7.1 on Windows.

### dbt models
- `stg_pings`: 7,623,252 cleaned ping rows.
- `int_store_visits`: 273,196 ping-to-store visits.
- `fct_store_hourly_visits`: 1,680 store/date/hour rows.
- `fct_store_hourly_profile`: 480 store/hour profiles.

All five dbt models rebuilt successfully. All 24 dbt data tests passed on 23 November 2026.

### Spatial verification
The 64-sided polygon check found the following pings inside store catchments:

| Store | Pings inside polygon |
|---|---:|
| S01 MG Road | 43,793 |
| S02 Indiranagar | 40,238 |
| S03 Koramangala | 39,844 |
| S04 Whitefield | 21,446 |
| S05 Electronic City | 19,803 |
| S06 Jayanagar | 25,122 |
| S07 Malleshwaram | 23,686 |
| S08 HSR Layout | 26,410 |
| S09 Hebbal | 14,352 |
| S10 Marathahalli | 18,280 |

The Apache Sedona smoke test passed:

| Ping | Expected distance | Result |
|---|---:|---|
| D1 | 78 m | Inside |
| D2 | 428 m | Inside |
| D3 | 2,968 m | Outside |

A one-million-ping Apache Sedona spatial join also passed in 33 seconds with 2 GB of
driver memory. Spark used a `BroadcastIndexJoin`, found 37,355 ping/store pairs, and saved
the result to `data/pings_in_catchments.csv`.

## Key insight
Store MG Road has a commuter pattern, while the complete hourly grid prevents quiet hours from
being omitted. The rush-hour test confirms higher weekday activity at 8:00 and 18:00 than at
13:00.

## Review dashboard
The Week 3 React dashboard is described in the README. It shows the full-week hourly profile,
store catchments, shared-device overlap, and a candidate-site shortlist.

## Data-quality decisions
- Raw Snowflake tables are preserved unchanged.
- Duplicate pings are removed only in dbt staging.
- Hour combinations with no visitors are retained as zero-valued rows.
- Every result is documented as synthetic data.

## Remaining work
## Week 3 completion (Days 15–21)
- Added `fct_store_cannibalization` with shared-device audience overlap for all 45 store pairs.
- Added checks for pair uniqueness and valid overlap rates; the full dbt suite now has 30 passing tests.
- Built a React dashboard with a Leaflet catchment map, full-week hourly profiles, and an interactive overlap table.
- Added five synthetic candidate zones ranked by observed footfall and incumbent-catchment coverage.

Week 4 remains for Airflow orchestration, the 3D H3 map, and final review. The audience and
site scores are screening proxies, not causal sales or revenue forecasts.
