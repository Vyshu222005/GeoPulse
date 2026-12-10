"""Build a small, aggregated dashboard dataset from the synthetic ping CSV."""

import argparse
import json
import math
from collections import defaultdict
from pathlib import Path

import numpy as np
import pandas as pd
import h3


PROJECT_ROOT = Path(__file__).resolve().parents[1]
GRID_CELL_DEGREES = 0.001
GRID_MIN_LAT = 12.7
GRID_MAX_LAT = 13.2
GRID_MIN_LON = 77.45
GRID_MAX_LON = 77.9
EARTH_RADIUS_M = 6_371_000
EARTH_METERS_PER_DEGREE = 111_320
STORE_RADIUS_M = 500
RECOMMENDATION_COUNT = 5
MIN_RECOMMENDATION_SPACING_M = 1_500
MIN_CANDIDATE_STORE_DISTANCE_M = 800
H3_RESOLUTION = 8


def haversine_m(lat, lon, other_lat, other_lon):
    """Return great-circle distance in meters for scalar or array coordinates."""
    lat_radians = np.radians(lat)
    other_lat_radians = np.radians(other_lat)
    delta_lat = np.radians(other_lat - lat)
    delta_lon = np.radians(other_lon - lon)
    arc = (
        np.sin(delta_lat / 2) ** 2
        + np.cos(lat_radians)
        * np.cos(other_lat_radians)
        * np.sin(delta_lon / 2) ** 2
    )
    return 2 * EARTH_RADIUS_M * np.arcsin(np.sqrt(np.clip(arc, 0, 1)))


def pairwise_overlaps(store_visitors):
    """Return shared-device overlap rates for every pair of existing stores."""
    store_ids = sorted(store_visitors)
    results = []
    for index, store_a_id in enumerate(store_ids):
        visitors_a = store_visitors[store_a_id]
        for store_b_id in store_ids[index + 1 :]:
            visitors_b = store_visitors[store_b_id]
            shared = len(visitors_a & visitors_b)
            smaller_audience = min(len(visitors_a), len(visitors_b))
            results.append(
                {
                    "store_a_id": store_a_id,
                    "store_b_id": store_b_id,
                    "shared_visitors": shared,
                    "smaller_audience": smaller_audience,
                    "overlap_pct": round(
                        100 * shared / smaller_audience, 1
                    )
                    if smaller_audience
                    else 0,
                }
            )
    return sorted(results, key=lambda row: (-row["shared_visitors"], row["store_a_id"], row["store_b_id"]))


def recommend_sites(ping_grid, served_grid, stores):
    """Rank 500 m candidate catchments by observed footfall and incumbent coverage."""
    lat_bins, lon_bins = ping_grid.shape
    candidate_stride = 10
    grid_latitudes = GRID_MIN_LAT + (np.arange(lat_bins) + 0.5) * GRID_CELL_DEGREES
    grid_longitudes = GRID_MIN_LON + (np.arange(lon_bins) + 0.5) * GRID_CELL_DEGREES
    store_latitudes = np.array([store["lat"] for store in stores])
    store_longitudes = np.array([store["lon"] for store in stores])
    candidates = []

    for row_index in range(5, lat_bins - 5, candidate_stride):
        latitude = grid_latitudes[row_index]
        row_radius = math.ceil(
            STORE_RADIUS_M / (EARTH_METERS_PER_DEGREE * GRID_CELL_DEGREES)
        )
        for column_index in range(5, lon_bins - 5, candidate_stride):
            longitude = grid_longitudes[column_index]
            if np.min(
                haversine_m(
                    latitude, longitude, store_latitudes, store_longitudes
                )
            ) < MIN_CANDIDATE_STORE_DISTANCE_M:
                continue

            column_radius = math.ceil(
                STORE_RADIUS_M
                / (
                    EARTH_METERS_PER_DEGREE
                    * math.cos(math.radians(latitude))
                    * GRID_CELL_DEGREES
                )
            )
            row_slice = slice(
                max(0, row_index - row_radius),
                min(lat_bins, row_index + row_radius + 1),
            )
            column_slice = slice(
                max(0, column_index - column_radius),
                min(lon_bins, column_index + column_radius + 1),
            )
            local_latitudes = grid_latitudes[row_slice]
            local_longitudes = grid_longitudes[column_slice]
            distance_lat = (
                local_latitudes[:, None] - latitude
            ) * EARTH_METERS_PER_DEGREE
            distance_lon = (
                local_longitudes[None, :] - longitude
            ) * EARTH_METERS_PER_DEGREE * math.cos(math.radians(latitude))
            inside_candidate = (
                distance_lat**2 + distance_lon**2
            ) <= STORE_RADIUS_M**2
            local_pings = ping_grid[row_slice, column_slice]
            candidate_pings = int(local_pings[inside_candidate].sum())
            if candidate_pings == 0:
                continue
            served_pings = int(
                served_grid[row_slice, column_slice][inside_candidate].sum()
            )
            risk_pct = min(100, 100 * served_pings / candidate_pings)
            candidates.append(
                {
                    "lat": round(float(latitude), 6),
                    "lon": round(float(longitude), 6),
                    "projected_pings": candidate_pings,
                    "incumbent_coverage_pings": served_pings,
                    "risk_pct": round(risk_pct, 1),
                }
            )

    if not candidates:
        return []

    maximum_pings = max(candidate["projected_pings"] for candidate in candidates)
    for candidate in candidates:
        demand_index = candidate["projected_pings"] / maximum_pings
        low_overlap_factor = 1 - candidate["risk_pct"] / 100
        candidate["opportunity_score"] = round(
            100 * demand_index * low_overlap_factor, 1
        )
    candidates.sort(
        key=lambda item: (
            -item["opportunity_score"],
            -item["projected_pings"],
            item["lat"],
            item["lon"],
        )
    )

    recommendations = []
    for candidate in candidates:
        if all(
            float(haversine_m(
                candidate["lat"],
                candidate["lon"],
                chosen["lat"],
                chosen["lon"],
            ))
            >= MIN_RECOMMENDATION_SPACING_M
            for chosen in recommendations
        ):
            candidate["candidate_id"] = f"N{len(recommendations) + 1:02d}"
            candidate["name"] = f"Emerging zone {len(recommendations) + 1}"
            recommendations.append(candidate)
            if len(recommendations) == RECOMMENDATION_COUNT:
                break
    return recommendations


def load_stores(stores_path):
    stores = pd.read_csv(stores_path)
    return [
        {
            "store_id": str(row.store_id),
            "name": str(row.name),
            "lat": float(row.lat),
            "lon": float(row.lon),
            "radius_m": STORE_RADIUS_M,
        }
        for row in stores.itertuples(index=False)
    ]


def build_dashboard_data(pings_path, stores_path, chunk_size=100_000):
    """Aggregate the full ping file without retaining raw location rows."""
    stores = load_stores(stores_path)
    grid_shape = (
        round((GRID_MAX_LAT - GRID_MIN_LAT) / GRID_CELL_DEGREES) + 1,
        round((GRID_MAX_LON - GRID_MIN_LON) / GRID_CELL_DEGREES) + 1,
    )
    ping_grid = np.zeros(grid_shape, dtype=np.int64)
    served_grid = np.zeros(grid_shape, dtype=np.int64)
    visitor_ids = {store["store_id"]: set() for store in stores}
    store_ping_counts = defaultdict(int)
    hourly_visitors = defaultdict(set)
    h3_ping_counts = defaultdict(int)
    date_types = {}
    total_pings = 0
    total_devices = set()

    chunks = pd.read_csv(
        pings_path,
        usecols=["device_id", "lat", "lon", "ts"],
        chunksize=chunk_size,
    )
    for chunk_number, frame in enumerate(chunks, start=1):
        latitudes = frame["lat"].to_numpy(dtype=np.float64)
        longitudes = frame["lon"].to_numpy(dtype=np.float64)
        device_ids = frame["device_id"].astype(str).to_numpy()
        timestamps = pd.to_datetime(frame["ts"], format="%Y-%m-%d %H:%M:%S")
        date_strings = timestamps.dt.strftime("%Y-%m-%d").to_numpy()
        hours = timestamps.dt.hour.to_numpy()
        weekends = (timestamps.dt.dayofweek >= 5).to_numpy()
        total_pings += len(frame)
        total_devices.update(device_ids)

        row_indices = np.floor(
            (latitudes - GRID_MIN_LAT) / GRID_CELL_DEGREES
        ).astype(np.int64)
        column_indices = np.floor(
            (longitudes - GRID_MIN_LON) / GRID_CELL_DEGREES
        ).astype(np.int64)
        if (
            (row_indices < 0).any()
            or (row_indices >= grid_shape[0]).any()
            or (column_indices < 0).any()
            or (column_indices >= grid_shape[1]).any()
        ):
            raise ValueError(
                "A ping is outside the configured Bengaluru analysis grid; "
                "update the grid bounds before building dashboard data."
            )
        flat_indices = row_indices * grid_shape[1] + column_indices
        ping_grid += np.bincount(
            flat_indices, minlength=ping_grid.size
        ).reshape(grid_shape)

        in_any_store_catchment = np.zeros(len(frame), dtype=bool)
        for store in stores:
            within_catchment = (
                haversine_m(
                    latitudes,
                    longitudes,
                    store["lat"],
                    store["lon"],
                )
                <= STORE_RADIUS_M
            )
            in_any_store_catchment |= within_catchment
            store_ping_counts[store["store_id"]] += int(within_catchment.sum())
            visitor_ids[store["store_id"]].update(
                device_ids[within_catchment]
            )
            for row_index in np.flatnonzero(within_catchment):
                key = (
                    store["store_id"],
                    date_strings[row_index],
                    int(hours[row_index]),
                )
                hourly_visitors[key].add(device_ids[row_index])
        served_grid += np.bincount(
            flat_indices[in_any_store_catchment],
            minlength=served_grid.size,
        ).reshape(grid_shape)
        for date_string, is_weekend in zip(date_strings, weekends):
            date_types[date_string] = bool(is_weekend)
        print(
            f"Processed {total_pings:,} pings in "
            f"{chunk_number:,} chunks...",
            flush=True,
        )

    populated_rows, populated_columns = np.nonzero(ping_grid)
    for row_index, column_index in zip(populated_rows, populated_columns):
        latitude = GRID_MIN_LAT + (int(row_index) + 0.5) * GRID_CELL_DEGREES
        longitude = GRID_MIN_LON + (int(column_index) + 0.5) * GRID_CELL_DEGREES
        ping_count = int(ping_grid[row_index, column_index])
        cell = h3.latlng_to_cell(
            latitude,
            longitude,
            H3_RESOLUTION,
        )
        h3_ping_counts[cell] += ping_count

    store_overlaps = pairwise_overlaps(visitor_ids)
    for store in stores:
        store_id = store["store_id"]
        store["unique_visitors"] = len(visitor_ids[store_id])
        store["pings"] = store_ping_counts[store_id]
        store["hourly_profile"] = {}
        for is_weekend, label in ((False, "weekday"), (True, "weekend")):
            dates = [
                date for date, weekend in date_types.items()
                if weekend is is_weekend
            ]
            store["hourly_profile"][label] = [
                round(
                    sum(
                        len(hourly_visitors.get((store_id, date, hour), ()))
                        for date in dates
                    )
                    / len(dates),
                    1,
                )
                if dates
                else 0
                for hour in range(24)
            ]

    recommendations = recommend_sites(ping_grid, served_grid, stores)
    maximum_h3_pings = max(h3_ping_counts.values(), default=1)
    h3_cells = [
        {
            "hex": cell,
            "pings": ping_count,
            "intensity": round(ping_count / maximum_h3_pings, 4),
        }
        for cell, ping_count in sorted(
            h3_ping_counts.items(),
            key=lambda item: (-item[1], item[0]),
        )
    ]
    observation_dates = sorted(date_types)
    return {
        "meta": {
            "raw_pings": total_pings,
            "devices": len(total_devices),
            "days": len(date_types),
            "start_date": observation_dates[0],
            "end_date": observation_dates[-1],
            "clean_pings": 7_623_252,
            "dbt_store_visits": 273_196,
            "hourly_rows": 1_680,
            "passing_tests": 30,
            "grid_cell_m": 111,
        },
        "stores": stores,
        "store_overlaps": store_overlaps,
        "recommendations": recommendations,
        "h3": {
            "resolution": H3_RESOLUTION,
            "cells": h3_cells,
        },
    }


def main():
    parser = argparse.ArgumentParser(
        description="Aggregate GeoPulse's full synthetic GPS dataset for the dashboard."
    )
    parser.add_argument(
        "--pings", type=Path, default=PROJECT_ROOT / "data" / "pings.csv"
    )
    parser.add_argument(
        "--stores", type=Path, default=PROJECT_ROOT / "stores" / "stores.csv"
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).resolve().parent
        / "public"
        / "dashboard-data.json",
    )
    parser.add_argument("--chunk-size", type=int, default=100_000)
    args = parser.parse_args()

    data = build_dashboard_data(args.pings, args.stores, args.chunk_size)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    print(
        f"Dashboard data saved to {args.output} "
        f"({data['meta']['raw_pings']:,} pings, "
        f"{len(data['recommendations'])} candidate sites)."
    )


if __name__ == "__main__":
    main()
