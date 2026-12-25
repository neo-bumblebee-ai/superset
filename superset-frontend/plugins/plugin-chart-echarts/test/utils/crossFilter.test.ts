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
import { AxisType } from '@superset-ui/core';
import {
  canCrossFilterByAxis,
  dimUnselected,
  getMarkCrossFilter,
  getTimeBucketRange,
  getNearestPoint,
} from '../../src/utils/crossFilter';

const FEBRUARY = Date.UTC(2024, 1, 1);

test('a time bucket becomes a range with an exclusive end', () => {
  expect(getTimeBucketRange(FEBRUARY, 'P1M')).toBe(
    '2024-02-01T00:00:00 : 2024-03-01T00:00:00',
  );
  expect(getTimeBucketRange(Date.UTC(2024, 0, 1), 'P3M')).toBe(
    '2024-01-01T00:00:00 : 2024-04-01T00:00:00',
  );
  expect(getTimeBucketRange(Date.UTC(2024, 11, 1), 'P1M')).toBe(
    '2024-12-01T00:00:00 : 2025-01-01T00:00:00',
  );
  expect(getTimeBucketRange(FEBRUARY, 'P1D')).toBe(
    '2024-02-01T00:00:00 : 2024-02-02T00:00:00',
  );
  expect(getTimeBucketRange(null, 'P1M')).toBeUndefined();
  expect(getTimeBucketRange('not a date', 'P1M')).toBeUndefined();
});

test('an axis of names or time buckets can filter, a number axis cannot', () => {
  expect(canCrossFilterByAxis(AxisType.Category)).toBe(true);
  expect(canCrossFilterByAxis(AxisType.Time, 'P1M')).toBe(true);
  expect(canCrossFilterByAxis(AxisType.Time)).toBe(false);
  expect(canCrossFilterByAxis(AxisType.Time, 'PT6H')).toBe(false);
  expect(canCrossFilterByAxis(AxisType.Value, 'P1M')).toBe(false);
});

test('clicking a month sets the time range and clicking it again clears it', () => {
  const part = {
    column: 'month_end',
    value: FEBRUARY,
    label: 'Feb 2024',
    timeGrain: 'P1M',
  };
  const { dataMask, isCurrentValueSelected } = getMarkCrossFilter([part], []);
  expect(isCurrentValueSelected).toBe(false);
  expect(dataMask.extraFormData).toEqual({
    time_range: '2024-02-01T00:00:00 : 2024-03-01T00:00:00',
  });
  expect(dataMask.filterState).toEqual({
    label: 'Feb 2024',
    value: [String(FEBRUARY)],
    selectedValues: [String(FEBRUARY)],
    filters: { month_end: [FEBRUARY] },
  });

  const again = getMarkCrossFilter([part], [String(FEBRUARY)]);
  expect(again.isCurrentValueSelected).toBe(true);
  expect(again.dataMask).toEqual({
    extraFormData: {},
    filterState: { value: null, selectedValues: null },
  });
});

test('clicking a cell filters by both of its columns', () => {
  const parts = [
    { column: 'line', value: 'Property' },
    { column: 'broker', value: null },
  ];
  expect(getMarkCrossFilter(parts, []).dataMask.extraFormData).toEqual({
    filters: [
      { col: 'line', op: 'IN', val: ['Property'] },
      { col: 'broker', op: 'IS NULL' },
    ],
  });
  // Another cell in the same row is a new selection, not a second click
  expect(
    getMarkCrossFilter(parts, ['Property', 'Fernhill']).isCurrentValueSelected,
  ).toBe(false);
});

test('fades every mark but the selected one and keeps its style', () => {
  const data = [
    ['a', 1],
    { value: ['b', -2], label: { position: 'outside' } },
    ['c', 3],
  ];
  expect(dimUnselected<any>(data, ([name]) => name === 'a')).toEqual([
    ['a', 1],
    {
      value: ['b', -2],
      label: { position: 'outside' },
      itemStyle: { opacity: 0.3 },
    },
    { value: ['c', 3], itemStyle: { opacity: 0.3 } },
  ]);
});

const lineChart = (data: unknown[]) =>
  ({
    getOption: () => ({ series: [{ data: [] }, { data }] }),
    // 100 pixels per step across, and 10 per unit down
    convertToPixel: (_: unknown, [x, y]: [string | number, number]) => [
      (typeof x === 'string' ? ['Auto', 'Home', 'Life'].indexOf(x) : x) * 100,
      y * 10,
    ],
  }) as any;

test.each([
  [
    'names',
    [
      ['Auto', 5],
      ['Home', 3],
      ['Life', 9],
    ],
    ['Home', 3],
  ],
  [
    'times',
    [
      [0, 5],
      [1, 3],
      [2, 9],
    ],
    [1, 3],
  ],
  ['styled points', [{ value: [0, 5] }, { value: [1, 3] }], [1, 3]],
])('a click on the line selects the nearest point: %s', (_, data, expected) => {
  const event = { seriesIndex: 1, event: { offsetX: 120, offsetY: 0 } };
  expect(getNearestPoint(event, lineChart(data))).toEqual(expected);
});

test('a click on a mark keeps its own point', () => {
  const event = { data: [2, 9], seriesIndex: 1, event: { offsetX: 0 } };
  expect(getNearestPoint(event, lineChart([[0, 5]]))).toEqual([2, 9]);
});

test('on a horizontal chart the nearest point is measured down the axis', () => {
  const event = { seriesIndex: 1, event: { offsetX: 0, offsetY: 28 } };
  expect(
    getNearestPoint(
      event,
      lineChart([
        [0, 5],
        [1, 3],
      ]),
      1,
    ),
  ).toEqual([1, 3]);
});
