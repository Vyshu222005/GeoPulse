# Week 3: Cannibalization and New-Site Screening

## Existing-store audience overlap

`fct_store_cannibalization` compares every pair of existing stores using distinct device IDs
observed inside each 500 m catchment over the seven-day synthetic dataset.

For each pair:

- Shared visitors are devices observed in both catchments.
- Shared-audience percentage is shared visitors divided by the smaller store audience.
- The model includes pairs with zero shared visitors.

This is an audience-overlap proxy. It does not prove that one store caused lost sales at
another; sales, customer intent, and transaction data are not part of this synthetic project.

## Candidate-site screening

`dashboard/build_data.py` streams the full ping CSV and creates approximately 111 m spatial
cells. For each candidate center, it estimates seven-day pings in a 500 m zone and counts the
share of those pings that fall in any existing store catchment.

The transparent opportunity score is:

```
100 x (candidate pings / highest candidate pings)
    x (1 - incumbent-covered share)
```

The shortlist excludes centers within 800 m of an existing store and keeps recommended sites
at least 1.5 km apart. It is a relative screening score, not a revenue forecast. Results can
vary slightly from Snowflake's GEOGRAPHY distance model because candidate footfall is
aggregated into grid cells.

All locations and activity in the project are synthetic.
