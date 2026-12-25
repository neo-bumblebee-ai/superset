/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import { TimeGranularity } from '@superset-ui/core';

/** Charts narrower than this are on a phone or in a narrow column. */
const NARROW_CHART_WIDTH = 480;
/** Room the value axes take beside the plot. */
const VALUE_AXES_WIDTH = 130;
const CHARACTER_WIDTH = 7;
const LABEL_GAP = 10;

type LabelFormatter = ((value: any) => string) & { id?: string };

/**
 * On a narrow chart, label every second, third, fourth, sixth or twelfth month. Without this,
 * ECharts drops whichever labels collide and leaves uneven gaps.
 */
export function spaceMonthLabels(
  formatter: LabelFormatter,
  {
    width,
    timeGrain,
    months,
  }: { width: number; timeGrain?: string; months: unknown[] },
): LabelFormatter {
  const count = new Set(months.map(String)).size;
  if (
    width >= NARROW_CHART_WIDTH ||
    timeGrain !== TimeGranularity.MONTH ||
    count < 2
  ) {
    return formatter;
  }
  const label =
    String(formatter(months[0])).length * CHARACTER_WIDTH + LABEL_GAP;
  const perLabel = (count * label) / Math.max(width - VALUE_AXES_WIDTH, 1);
  const step = [1, 2, 3, 4, 6, 12].find(size => size >= perLabel) ?? 12;
  if (step === 1) {
    return formatter;
  }
  const spaced: LabelFormatter = value =>
    new Date(value).getUTCMonth() % step === 0 ? formatter(value) : '';
  spaced.id = formatter.id;
  return spaced;
}
