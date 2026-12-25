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
import { AxisType, ChartProps, VizType } from '@superset-ui/core';
import { supersetTheme } from '@apache-superset/core/theme';
import { GenericDataType } from '@apache-superset/core/common';
import { render } from '../../../../spec/helpers/testing-library';
import EchartsBubble from '../Bubble/EchartsBubble';
import bubbleTransformProps from '../Bubble/transformProps';
import Heatmap from '../Heatmap/Heatmap';
import heatmapTransformProps from '../Heatmap/transformProps';
import EchartsMixedTimeseries from '../MixedTimeseries/EchartsMixedTimeseries';
import type { EchartsProps } from '../types';

const mockEchart = jest.fn();
const mockMonths = [Date.UTC(2024, 0, 1), Date.UTC(2024, 1, 1)];
const mockChart = {
  getOption: () => ({
    series: [{ data: [] }, { data: mockMonths.map(month => [month, 1]) }],
  }),
  convertToPixel: (_: unknown, [x]: number[]) => [
    mockMonths.indexOf(x) * 100,
    0,
  ],
};

jest.mock('../components/Echart', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof import('react')>('react')
    .forwardRef((props: EchartsProps, ref) => {
      mockEchart(props);
      jest
        .requireActual<typeof import('react')>('react')
        .useImperativeHandle(ref, () => ({
          getEchartInstance: () => mockChart,
        }));
      return null;
    }),
}));

const latest = () => mockEchart.mock.calls.at(-1)[0] as EchartsProps;
const click = (event: object) => latest().eventHandlers?.click(event);

const chartProps = (
  formData: object,
  queryData: object,
  selectedValues?: string[],
  emitCrossFilters = true,
) => {
  const setDataMask = jest.fn();
  const props = new ChartProps({
    formData,
    width: 800,
    height: 600,
    queriesData: [queryData],
    theme: supersetTheme,
    filterState: { selectedValues },
    hooks: { setDataMask },
    emitCrossFilters,
  }) as any;
  return { props, setDataMask };
};

const heatmapForm = {
  viz_type: VizType.Heatmap,
  x_axis: 'line',
  groupby: 'broker',
  metric: 'loss_ratio',
  sort_x_axis: 'alpha_asc',
  sort_y_axis: 'alpha_asc',
  border_color: { r: 0, g: 0, b: 0, a: 1 },
  value_bounds: [null, null],
};
const heatmapData = {
  colnames: ['line', 'broker', 'loss_ratio'],
  coltypes: [
    GenericDataType.String,
    GenericDataType.String,
    GenericDataType.Numeric,
  ],
  data: [
    { line: 'Property', broker: 'Fernhill', loss_ratio: 0.2 },
    { line: 'Casualty', broker: 'Lumen', loss_ratio: 0.6 },
  ],
};

test('clicking a heatmap cell filters by its column and row', () => {
  const { props, setDataMask } = chartProps(heatmapForm, heatmapData);
  render(<Heatmap {...heatmapTransformProps(props)} />);
  click({ value: [1, 0, 0.2] });
  expect(setDataMask.mock.calls[0][0].extraFormData.filters).toEqual([
    { col: 'line', op: 'IN', val: ['Property'] },
    { col: 'broker', op: 'IN', val: ['Fernhill'] },
  ]);
});

test('a selected heatmap cell stays bright and a second click clears it', () => {
  const { props, setDataMask } = chartProps(heatmapForm, heatmapData, [
    'Property',
    'Fernhill',
  ]);
  render(<Heatmap {...heatmapTransformProps(props)} />);
  const { data } = (latest().echartOptions.series as any[])[0];
  expect(data).toEqual([
    [1, 0, 0.2],
    { value: [0, 1, 0.6], itemStyle: { opacity: 0.3 } },
  ]);
  click({ value: [1, 0, 0.2] });
  expect(setDataMask.mock.calls[0][0].extraFormData).toEqual({});
});

test('a chart ignores clicks when cross-filters are off', () => {
  const { props, setDataMask } = chartProps(
    heatmapForm,
    heatmapData,
    undefined,
    false,
  );
  render(<Heatmap {...heatmapTransformProps(props)} />);
  click({ value: [1, 0, 0.2] });
  expect(setDataMask).not.toHaveBeenCalled();
});

test('clicking a bubble filters by its name and its group', () => {
  const { props, setDataMask } = chartProps(
    {
      viz_type: VizType.Bubble,
      entity: 'client',
      series: 'line',
      x: 'earned',
      y: 'loss_ratio',
      size: 'written',
      max_bubble_size: '25',
    },
    {
      data: [
        {
          client: 'Pewterdale',
          line: 'Property',
          earned: 1,
          loss_ratio: 2,
          written: 3,
        },
      ],
    },
  );
  render(<EchartsBubble {...bubbleTransformProps(props)} />);
  click({ value: [1, 2, 3, 'Pewterdale', 'Property'] });
  expect(setDataMask.mock.calls[0][0].extraFormData.filters).toEqual([
    { col: 'client', op: 'IN', val: ['Pewterdale'] },
    { col: 'line', op: 'IN', val: ['Property'] },
  ]);
});

const mixedProps = (extra: object) =>
  ({
    width: 800,
    height: 600,
    echartOptions: {},
    formData: {},
    groupby: [],
    groupbyB: [],
    labelMap: {},
    labelMapB: {},
    seriesBreakdown: 2,
    selectedValues: [],
    emitCrossFilters: true,
    xValueFormatter: String,
    onFocusedSeries: jest.fn(),
    refs: {},
    xAxis: {
      label: 'Month end',
      column: 'month_end',
      type: AxisType.Time,
      timeGrain: 'P1M',
    },
    ...extra,
  }) as any;

test('clicking a month in a mixed chart sets the time range', () => {
  const setDataMask = jest.fn();
  render(<EchartsMixedTimeseries {...mixedProps({ setDataMask })} />);
  click({
    seriesName: 'Incurred claims',
    seriesIndex: 1,
    value: [Date.UTC(2024, 1, 1), 670000],
  });
  expect(setDataMask.mock.calls[0][0].extraFormData).toEqual({
    time_range: '2024-02-01T00:00:00 : 2024-03-01T00:00:00',
  });
});

test('clicking the line between two months selects the nearest month', () => {
  const setDataMask = jest.fn();
  render(<EchartsMixedTimeseries {...mixedProps({ setDataMask })} />);
  // ECharts only names the series when the line itself is clicked.
  click({
    seriesName: 'Loss ratio',
    seriesIndex: 1,
    event: { offsetX: 80, offsetY: 10 },
  });
  expect(setDataMask.mock.calls[0][0].extraFormData).toEqual({
    time_range: '2024-02-01T00:00:00 : 2024-03-01T00:00:00',
  });
});

test('a mixed chart split by a dimension still filters by the dimension', () => {
  const setDataMask = jest.fn();
  render(
    <EchartsMixedTimeseries
      {...mixedProps({
        setDataMask,
        groupby: ['line'],
        labelMap: { Property: ['Property'] },
      })}
    />,
  );
  click({
    seriesName: 'Property',
    seriesIndex: 0,
    value: [Date.UTC(2024, 1, 1), 670000],
  });
  expect(setDataMask.mock.calls[0][0].extraFormData.filters).toEqual([
    { col: 'line', op: 'IN', val: ['Property'] },
  ]);
});
