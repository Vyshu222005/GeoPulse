# Day 23: 3D H3 Map

Day 23 adds a spatial H3 density layer to the GeoPulse dashboard.

## Implementation

- Python `h3` aggregates the 111 m dashboard grid into H3 resolution-8 hexagons.
- `dashboard/build_data.py` adds a `h3.cells` array to `dashboard-data.json`.
- Deck.gl renders extruded H3 hexagons on the React dashboard.
- Existing stores are shown as fixed location markers.
- The elevation control changes the visual hex height.

## Limitations

The hex layer is a visualization of synthetic ping density. Hex height and color are not
revenue, footfall, or sales forecasts. Resolution-8 H3 areas are an analysis and display
choice, and lower-resolution or actual sales data may produce different patterns.

## Regenerate and run

```powershell
python dashboard\build_data.py
npm.cmd --prefix dashboard run dev
```
