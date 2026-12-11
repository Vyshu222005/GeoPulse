"""Run repeatable local verification checks for the GeoPulse project."""

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys


PROJECT_ROOT = Path(__file__).resolve().parent


def run(command, cwd=None):
    print(f"\n$ {' '.join(str(part) for part in command)}")
    result = subprocess.run(
        [str(part) for part in command],
        cwd=cwd or PROJECT_ROOT,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"Verification command failed with exit code {result.returncode}"
        )


def check_required_files():
    required = [
        "dags/geopulse_pipeline.py",
        "dashboard/build_data.py",
        "dashboard/src/App.jsx",
        "dashboard/src/styles.css",
        "dashboard/public/dashboard-data.json",
        "dbt_geopulse/models/marts/fct_store_cannibalization.sql",
        "dbt_geopulse/tests/assert_store_cannibalization_valid.sql",
        "dbt_geopulse/tests/assert_store_cannibalization_pairs_unique.sql",
    ]
    missing = [path for path in required if not (PROJECT_ROOT / path).is_file()]
    if missing:
        raise RuntimeError(
            "Missing required files:\n- " + "\n- ".join(missing)
        )
    print(f"PASS required files: {len(required)} checked")


def check_dashboard_data():
    data_path = PROJECT_ROOT / "dashboard" / "public" / "dashboard-data.json"
    data = json.loads(data_path.read_text(encoding="utf-8"))

    if len(data.get("stores", [])) != 10:
        raise RuntimeError("Dashboard data does not contain 10 stores")
    if len(data.get("store_overlaps", [])) != 45:
        raise RuntimeError("Dashboard data does not contain 45 store pairs")
    if len(data.get("recommendations", [])) != 5:
        raise RuntimeError("Dashboard data does not contain 5 recommendations")

    h3_data = data.get("h3", {})
    h3_cells = h3_data.get("cells", [])
    if h3_data.get("resolution") != 8:
        raise RuntimeError("H3 resolution is not 8")
    if not h3_cells:
        raise RuntimeError("H3 dashboard data contains no cells")

    print(
        "PASS dashboard data:"
        f" 10 stores, 45 pairs, 5 candidates, {len(h3_cells)} H3 cells"
    )


def main():
    parser = argparse.ArgumentParser(
        description="Verify the GeoPulse data, tests, and dashboard build."
    )
    parser.add_argument(
        "--skip-build",
        action="store_true",
        help="Skip the Vite production build.",
    )
    args = parser.parse_args()

    check_required_files()
    check_dashboard_data()

    run(
        [sys.executable, "-m", "py_compile", "dags/geopulse_pipeline.py",
         "dashboard/build_data.py"],
    )
    run(
        [sys.executable, "-m", "unittest", "test_build_data.py"],
        cwd=PROJECT_ROOT / "dashboard",
    )

    if not args.skip_build:
        npm = "npm.cmd" if os.name == "nt" else "npm"
        run([npm, "run", "build"], cwd=PROJECT_ROOT / "dashboard")

    print("\nGeoPulse verification: PASS")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (RuntimeError, json.JSONDecodeError, OSError) as error:
        print(f"\nGeoPulse verification: FAIL\n{error}", file=sys.stderr)
        raise SystemExit(1)
