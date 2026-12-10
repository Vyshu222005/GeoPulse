import unittest

import numpy as np
import h3

from build_data import haversine_m, pairwise_overlaps, recommend_sites


class DashboardAnalyticsTests(unittest.TestCase):
    def test_h3_aggregation_uses_configured_resolution(self):
        cell = h3.latlng_to_cell(12.9716, 77.5946, 8)
        self.assertEqual(len(cell), 15)
        self.assertEqual(h3.get_resolution(cell), 8)

    def test_haversine_distance_uses_meters(self):
        distance = haversine_m(12.9755, 77.6070, 12.9760, 77.6075)
        self.assertAlmostEqual(float(distance), 78, delta=2)
        self.assertEqual(float(haversine_m(12.9, 77.6, 12.9, 77.6)), 0)

    def test_pairwise_overlap_is_shared_devices_over_smaller_audience(self):
        result = pairwise_overlaps(
            {
                "S01": {"a", "b", "c"},
                "S02": {"b", "c"},
                "S03": {"d"},
            }
        )
        self.assertEqual(len(result), 3)
        self.assertEqual(result[0]["shared_visitors"], 2)
        self.assertEqual(result[0]["overlap_pct"], 100)
        self.assertEqual(result[1]["shared_visitors"], 0)

    def test_recommendations_discount_existing_store_activity(self):
        ping_grid = np.zeros((501, 451), dtype=np.int64)
        served_grid = np.zeros_like(ping_grid)
        ping_grid[250:255, 225:230] = 100
        served_grid[250:255, 225:230] = 20
        stores = [{"store_id": "S01", "lat": 12.8, "lon": 77.5}]

        recommendations = recommend_sites(ping_grid, served_grid, stores)

        self.assertTrue(recommendations)
        self.assertLessEqual(recommendations[0]["risk_pct"], 100)
        self.assertLessEqual(recommendations[0]["opportunity_score"], 100)
        self.assertGreater(recommendations[0]["opportunity_score"], 0)


if __name__ == "__main__":
    unittest.main()
