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
import {
  AxisType,
  ContextMenuFilters,
  DataRecordValue,
  QueryFormColumn,
  TimeGranularity,
  createTimeRangeFromGranularity,
  getColumnLabel,
} from '@superset-ui/core';
import type { EChartsType } from 'echarts/core';
import { OpacityEnum } from '../constants';

type CrossFilter = NonNullable<ContextMenuFilters['crossFilter']>;

export type CrossFilterPart = {
  /** The column as the query knows it, not its display name. */
  column: QueryFormColumn;
  value: DataRecordValue;
  /** What to show in the filter bar. Defaults to the value. */
  label?: string;
  /** Set for a time bucket: the click then selects the whole bucket. */
  timeGrain?: string;
};

/** The buckets whose length is known. Any other grain leaves the chart without a click. */
const isKnownGrain = (timeGrain?: string) =>
  Object.values(TimeGranularity).includes(timeGrain as TimeGranularity);

const toDateTime = (time: number) => new Date(time).toISOString().slice(0, 19);

/** `2024-02-01T00:00:00 : 2024-03-01T00:00:00` for February. The end is exclusive. */
export function getTimeBucketRange(
  value: DataRecordValue,
  timeGrain: string,
): string | undefined {
  const start = new Date(value as number | string | Date);
  if (
    value === null ||
    !isKnownGrain(timeGrain) ||
    Number.isNaN(start.getTime())
  ) {
    return undefined;
  }
  const [since, until] = createTimeRangeFromGranularity(
    start,
    timeGrain as TimeGranularity,
  );
  return `${toDateTime(since.getTime())} : ${toDateTime(until.getTime() + 1)}`;
}

/** A chart filters by its x-axis when that axis is a list of names, or time cut into buckets. */
export const canCrossFilterByAxis = (axisType: AxisType, timeGrain?: string) =>
  axisType === AxisType.Category ||
  (axisType === AxisType.Time && isKnownGrain(timeGrain));

/**
 * The cross-filter for one clicked mark. Clicking the selected mark again clears it.
 *
 * A name filters by its column. A time bucket sets the time range instead, as the dashboard's
 * time range filter does, so it reaches charts whose time column has another name.
 */
export function getMarkCrossFilter(
  parts: CrossFilterPart[],
  selectedValues: string[],
): CrossFilter {
  const values = parts.map(({ value }) => String(value));
  const isCurrentValueSelected =
    values.length === selectedValues.length &&
    values.every((value, index) => value === selectedValues[index]);
  if (isCurrentValueSelected) {
    return {
      dataMask: {
        extraFormData: {},
        filterState: { value: null, selectedValues: null },
      },
      isCurrentValueSelected,
    };
  }

  const ranges = parts.map(({ value, timeGrain }) =>
    timeGrain ? getTimeBucketRange(value, timeGrain) : undefined,
  );
  const filters = parts
    .filter((_, index) => !ranges[index])
    .map(({ column, value }) =>
      value === null || value === undefined
        ? { col: column, op: 'IS NULL' as const }
        : {
            col: column,
            op: 'IN' as const,
            val: [value as string | number | boolean],
          },
    );
  const timeRange = ranges.find(Boolean);
  return {
    dataMask: {
      extraFormData: {
        ...(filters.length ? { filters } : {}),
        ...(timeRange ? { time_range: timeRange } : {}),
      },
      filterState: {
        label: parts
          .map(({ label, value }) => label ?? String(value))
          .join(', '),
        value: values,
        selectedValues: values,
        // The filter bar takes the column's name from here when there is only a time range.
        filters: Object.fromEntries(
          parts.map(({ column, value }) => [getColumnLabel(column), [value]]),
        ),
      },
    },
    isCurrentValueSelected,
  };
}

/** The dimension values of a series. With several metrics its labels start with the metric. */
export const getSeriesDimensions = (
  labelMap: Record<string, string[]>,
  seriesName: string,
  dimensionCount: number,
): string[] => (labelMap[seriesName] ?? [seriesName]).slice(-dimensionCount);

/** The numbers and names behind a clicked mark. A styled mark is an object that holds them. */
export const getClickedPoint = ({
  value,
  data,
}: {
  value?: unknown;
  data?: unknown;
}): any[] | undefined => [value, data].find(Array.isArray) as any[] | undefined;

type ClickEvent = {
  value?: unknown;
  data?: unknown;
  seriesIndex?: number;
  event?: { offsetX?: number; offsetY?: number };
};

/**
 * The clicked mark, or the nearest point of the series when the click landed on
 * the line or area itself: those events only name the series.
 */
export const getNearestPoint = (
  event: ClickEvent,
  chart: EChartsType | undefined,
  axisIndex = 0,
): any[] | undefined => {
  const point = getClickedPoint(event);
  const { seriesIndex, event: { offsetX, offsetY } = {} } = event;
  if (point || !chart || seriesIndex === undefined) {
    return point;
  }
  const clicked = [offsetX, offsetY][axisIndex];
  if (clicked === undefined) {
    return undefined;
  }
  const series = chart.getOption().series as { data?: unknown[] }[];
  let nearest: any[] | undefined;
  let shortest = Infinity;
  (series?.[seriesIndex]?.data ?? []).forEach(data => {
    const candidate = getClickedPoint({ data, value: (data as any)?.value });
    if (!candidate) {
      return;
    }
    const pixel = chart.convertToPixel({ seriesIndex }, candidate);
    const distance = Math.abs(pixel?.[axisIndex] - clicked);
    if (distance < shortest) {
      shortest = distance;
      nearest = candidate;
    }
  });
  return nearest;
};

/** Fade every mark of a series except the selected ones. */
export function dimUnselected<T>(
  data: T[],
  isSelected: (value: any[]) => boolean,
): T[] {
  return data.map((item: any) => {
    const value = Array.isArray(item) ? item : item?.value;
    if (!Array.isArray(value) || isSelected(value)) {
      return item;
    }
    return {
      ...(Array.isArray(item) ? { value } : item),
      itemStyle: { ...item.itemStyle, opacity: OpacityEnum.SemiTransparent },
    };
  });
}
