<!--
Licensed to the Apache Software Foundation (ASF) under one
or more contributor license agreements.  See the NOTICE file
distributed with this work for additional information
regarding copyright ownership.  The ASF licenses this file
to you under the Apache License, Version 2.0 (the
"License"); you may not use this file except in compliance
with the License.  You may obtain a copy of the License at

  http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing,
software distributed under the License is distributed on an
"AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, either express or implied.  See the License for the
specific language governing permissions and limitations
under the License.
-->

# Click to filter

Apache Superset 6.1.0 with two changes: clicking a mark filters the dashboard on every chart that shows groups or time, and dashboards have a [layout for phones](#on-a-phone). This is an independent fork, not an Apache Software Foundation release. Everything else is stock 6.1.0.

| Chart | 6.1.0 | Here |
|---|---|---|
| Mixed chart, no dimension | A click does nothing | Filters by the x-axis value |
| Bar, line, area with a time axis, no dimension | A click does nothing | Sets the time range to that bucket |
| Horizontal bar | Filters by the bar's number, so nothing matches | Filters by its name |
| X-axis column with a display name | Filters by the display name, which the database does not know | Filters by the column |
| Heatmap | A click does nothing | Filters by the cell's row and column |
| Bubble | A click does nothing | Filters by the bubble's name and group |
| Bar split by a dimension | Filters by the dimension only | Filters by the bar and the dimension |

- Clicking a line between two of its points selects the nearest one.
- Clicking the same mark again clears the filter. The other marks fade while it is on.
- A month, week or day sets the time range, as the time range filter does. It reaches charts whose time column has a different name, and it wins over the time range filter.
- A line, area or mixed chart with a dimension still filters by the dimension, as before.

The logic is in `superset-frontend/plugins/plugin-chart-echarts/src/utils/crossFilter.ts`.

## On a phone

Stock 6.1.0 draws the desktop page and shrinks it. Here, on screens up to 767px wide:

- Every chart takes the full width. Small tiles stand two in a row.
- A **Filters** button with the number of active filters opens them full screen. Applying them closes the panel.
- A heatmap leaves out values that do not fit their cell. Tap the cell to read them.
- A narrow chart by month labels every second or third month, at even gaps.
- Nothing changes in edit mode or in the saved layout.

The logic is in `superset-frontend/src/dashboard/util/phoneLayout.ts`.

## Dark theme

In 6.1.0 a mixed chart draws bright grid lines on the dark theme, because its two y-axes miss the theme's colours. Here they get them.

## Using it

Each release has the built web files. Unpack them over `/app/superset/static/assets` in the `apache/superset:6.1.0` image. To build them:

```bash
cd superset-frontend
npm ci
npm run build
```
