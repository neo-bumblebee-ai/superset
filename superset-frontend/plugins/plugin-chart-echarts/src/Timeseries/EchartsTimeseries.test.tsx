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
  render,
  waitFor,
  cleanup,
} from '../../../../spec/helpers/testing-library';
import { AxisType } from '@superset-ui/core';
import type { EChartsCoreOption } from 'echarts/core';
import type { ReactNode } from 'react';
import {
  LegendOrientation,
  LegendType,
  type EchartsHandler,
  type EchartsProps,
} from '../types';
import EchartsTimeseries from './EchartsTimeseries';
import {
  EchartsTimeseriesSeriesType,
  OrientationType,
  type EchartsTimeseriesFormData,
  type TimeseriesChartTransformedProps,
} from './types';

const mockEchart = jest.fn();

jest.mock('../components/Echart', () => {
  const { forwardRef } = jest.requireActual<typeof import('react')>('react');
  const MockEchart = forwardRef<EchartsHandler | null, EchartsProps>(
    (props, _ref) => {
      mockEchart(props);
      return null;
    },
  );
  MockEchart.displayName = 'MockEchart';
  return {
    __esModule: true,
    default: MockEchart,
  };
});

jest.mock('../components/ExtraControls', () => ({
  ExtraControls: ({ children }: { children?: ReactNode }) => (
    <div data-testid="extra-controls">{children}</div>
  ),
}));

const originalResizeObserver = globalThis.ResizeObserver;
const offsetHeightDescriptor = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  'offsetHeight',
);

let mockOffsetHeight = 0;

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      return mockOffsetHeight;
    },
  });
});

afterAll(() => {
  if (offsetHeightDescriptor) {
    Object.defineProperty(
      HTMLElement.prototype,
      'offsetHeight',
      offsetHeightDescriptor,
    );
  } else {
    delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight;
  }
});

afterEach(() => {
  cleanup();
  mockEchart.mockReset();
  (globalThis as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver =
    originalResizeObserver;
});

const defaultFormData: EchartsTimeseriesFormData & {
  vizType: string;
  dateFormat: string;
  numberFormat: string;
  granularitySqla?: string;
} = {
  annotationLayers: [],
  area: false,
  colorScheme: undefined,
  timeShiftColor: false,
  contributionMode: undefined,
  forecastEnabled: false,
  forecastPeriods: 0,
  forecastInterval: 0,
  forecastSeasonalityDaily: null,
  forecastSeasonalityWeekly: null,
  forecastSeasonalityYearly: null,
  logAxis: false,
  markerEnabled: false,
  markerSize: 1,
  metrics: [],
  minorSplitLine: false,
  minorTicks: false,
  opacity: 1,
  orderDesc: false,
  rowLimit: 0,
  seriesType: EchartsTimeseriesSeriesType.Line,
  stack: null,
  stackDimension: '',
  timeCompare: [],
  tooltipTimeFormat: undefined,
  showTooltipTotal: false,
  showTooltipPercentage: false,
  truncateXAxis: false,
  truncateYAxis: false,
  yAxisFormat: undefined,
  xAxisForceCategorical: false,
  xAxisTimeFormat: undefined,
  timeGrainSqla: undefined,
  forceMaxInterval: false,
  xAxisBounds: [null, null],
  yAxisBounds: [null, null],
  zoomable: false,
  richTooltip: false,
  xAxisLabelRotation: 0,
  xAxisLabelInterval: 0,
  showValue: false,
  onlyTotal: false,
  showExtraControls: true,
  percentageThreshold: 0,
  orientation: OrientationType.Vertical,
  datasource: '1__table',
  viz_type: 'echarts_timeseries',
  legendMargin: 0,
  legendOrientation: LegendOrientation.Top,
  legendType: LegendType.Plain,
  showLegend: false,
  legendSort: null,
  xAxisTitle: '',
  xAxisTitleMargin: 0,
  yAxisTitle: '',
  yAxisTitleMargin: 15,
  yAxisTitlePosition: '',
  time_range: 'No filter',
  granularity: undefined,
  granularity_sqla: undefined,
  sql: '',
  url_params: {},
  custom_params: {},
  extra_form_data: {},
  adhoc_filters: [],
  order_desc: false,
  row_limit: 0,
  row_offset: 0,
  time_grain_sqla: undefined,
  vizType: 'echarts_timeseries',
  dateFormat: 'smart_date',
  numberFormat: 'SMART_NUMBER',
};

const defaultProps: TimeseriesChartTransformedProps = {
  echartOptions: {} as EChartsCoreOption,
  formData: defaultFormData,
  height: 400,
  width: 800,
  onContextMenu: jest.fn(),
  setDataMask: jest.fn(),
  onLegendStateChanged: jest.fn(),
  refs: {},
  emitCrossFilters: false,
  coltypeMapping: {},
  onLegendScroll: jest.fn(),
  groupby: [],
  labelMap: {},
  setControlValue: jest.fn(),
  selectedValues: {},
  legendData: [],
  xValueFormatter: String,
  xAxis: {
    label: 'x',
    type: AxisType.Time,
  },
  onFocusedSeries: jest.fn(),
};

function getLatestHeight() {
  const lastCall = mockEchart.mock.calls.at(-1);
  expect(lastCall).toBeDefined();
  const [props] = lastCall as [EchartsProps];
  return props.height;
}

test('observes extra control height changes when ResizeObserver is available', async () => {
  const disconnectSpy = jest.fn();
  const observeSpy = jest.fn();

  class MockResizeObserver implements ResizeObserver {
    private static latestInstance: MockResizeObserver | null = null;
    private readonly callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      MockResizeObserver.latestInstance = this;
    }

    observe = (target: Element) => {
      observeSpy(target);
    };

    unobserve(_target: Element): void {}

    disconnect = () => {
      disconnectSpy();
    };

    trigger(entries: ResizeObserverEntry[] = []) {
      this.callback(entries, this);
    }

    static getLatestInstance() {
      return this.latestInstance;
    }
  }

  (globalThis as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver =
    MockResizeObserver as unknown as typeof ResizeObserver;

  mockOffsetHeight = 42;
  const { unmount } = render(<EchartsTimeseries {...defaultProps} />);

  await waitFor(() => {
    expect(getLatestHeight()).toBe(defaultProps.height - mockOffsetHeight);
  });

  expect(observeSpy).toHaveBeenCalledWith(expect.any(HTMLElement));

  mockOffsetHeight = 24;
  MockResizeObserver.getLatestInstance()?.trigger();

  await waitFor(() => {
    expect(getLatestHeight()).toBe(defaultProps.height - mockOffsetHeight);
  });

  expect(disconnectSpy).not.toHaveBeenCalled();

  expect(MockResizeObserver.getLatestInstance()).not.toBeNull();

  unmount();

  expect(disconnectSpy).toHaveBeenCalled();
});

test('falls back to window resize listener when ResizeObserver is unavailable', async () => {
  (globalThis as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver =
    undefined;

  const addEventListenerSpy = jest.spyOn(window, 'addEventListener');
  const removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');

  mockOffsetHeight = 30;

  const { unmount } = render(<EchartsTimeseries {...defaultProps} />);

  await waitFor(() => {
    expect(getLatestHeight()).toBe(defaultProps.height - mockOffsetHeight);
  });

  expect(addEventListenerSpy).toHaveBeenCalledWith(
    'resize',
    expect.any(Function),
  );

  mockOffsetHeight = 10;
  window.dispatchEvent(new Event('resize'));

  await waitFor(() => {
    expect(getLatestHeight()).toBe(defaultProps.height - mockOffsetHeight);
  });

  unmount();

  expect(removeEventListenerSpy).toHaveBeenCalledWith(
    'resize',
    expect.any(Function),
  );

  addEventListenerSpy.mockRestore();
  removeEventListenerSpy.mockRestore();
});

// Test for issue #25334: Bar chart cross-filter without dimensions
test('emits cross-filter on X-axis value when no dimensions and categorical X-axis', async () => {
  const setDataMaskMock = jest.fn();

  const propsWithCategoricalXAxis: TimeseriesChartTransformedProps = {
    ...defaultProps,
    emitCrossFilters: true,
    setDataMask: setDataMaskMock,
    groupby: [], // No dimensions
    xAxis: {
      label: 'category_column',
      type: AxisType.Category, // Categorical X-axis
    },
  };

  render(<EchartsTimeseries {...propsWithCategoricalXAxis} />);

  // Get the click handler from the mock
  const lastCall = mockEchart.mock.calls.at(-1);
  expect(lastCall).toBeDefined();
  const [props] = lastCall as [EchartsProps];
  expect(props.eventHandlers).toBeDefined();
  expect(props.eventHandlers?.click).toBeDefined();

  // Simulate a click event with X-axis data
  const clickHandler = props.eventHandlers?.click;
  if (clickHandler) {
    clickHandler({
      seriesName: 'Sales', // This is the metric name
      data: ['Product A', 100], // X-axis value is 'Product A'
      name: 'Product A',
      dataIndex: 0,
    });

    // Wait for the timer (TIMER_DURATION = 300ms)
    await waitFor(
      () => {
        expect(setDataMaskMock).toHaveBeenCalled();
      },
      { timeout: 500 },
    );

    // Verify the cross-filter uses the X-axis column and value, not the metric
    const dataMaskCall = setDataMaskMock.mock.calls[0][0];
    expect(dataMaskCall.extraFormData.filters).toEqual([
      {
        col: 'category_column', // X-axis column
        op: 'IN',
        val: ['Product A'], // X-axis value, not 'Sales' (metric)
      },
    ]);
  }
});

test('does not emit cross-filter when no dimensions and time-based X-axis', async () => {
  const setDataMaskMock = jest.fn();

  const propsWithTimeXAxis: TimeseriesChartTransformedProps = {
    ...defaultProps,
    emitCrossFilters: true,
    setDataMask: setDataMaskMock,
    groupby: [], // No dimensions
    xAxis: {
      label: '__timestamp',
      type: AxisType.Time, // Time-based X-axis (not categorical)
    },
  };

  render(<EchartsTimeseries {...propsWithTimeXAxis} />);

  const lastCall = mockEchart.mock.calls.at(-1);
  expect(lastCall).toBeDefined();
  const [props] = lastCall as [EchartsProps];

  // Simulate a click event
  const clickHandler = props.eventHandlers?.click;
  if (clickHandler) {
    clickHandler({
      seriesName: 'Sales',
      data: [1609459200000, 100], // Timestamp
      name: '2021-01-01',
      dataIndex: 0,
    });

    // Wait a bit and verify setDataMask was NOT called
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(setDataMaskMock).not.toHaveBeenCalled();
  }
});

const clickLatestChart = (event: object) => {
  const [props] = mockEchart.mock.calls.at(-1) as [EchartsProps];
  props.eventHandlers?.click(event);
};

test('clicking a time bucket sets the time range', async () => {
  const setDataMask = jest.fn();
  render(
    <EchartsTimeseries
      {...defaultProps}
      emitCrossFilters
      setDataMask={setDataMask}
      xAxis={{ label: 'Month', type: AxisType.Time, timeGrain: 'P1M' }}
    />,
  );
  // A negative bar is an object, so its point is only in `value`
  const value = [Date.UTC(2024, 1, 1), -5];
  clickLatestChart({ seriesName: 'Sales', data: { value }, value });
  await waitFor(() => expect(setDataMask).toHaveBeenCalledTimes(1));
  expect(setDataMask.mock.calls[0][0].extraFormData).toEqual({
    time_range: '2024-02-01T00:00:00 : 2024-03-01T00:00:00',
  });
});

test('clicking a horizontal bar filters by its name and the real column', async () => {
  const setDataMask = jest.fn();
  render(
    <EchartsTimeseries
      {...defaultProps}
      emitCrossFilters
      setDataMask={setDataMask}
      formData={{
        ...defaultFormData,
        orientation: OrientationType.Horizontal,
      }}
      xAxis={{
        label: 'Client country',
        column: 'client_country',
        type: AxisType.Category,
      }}
    />,
  );
  clickLatestChart({ seriesName: 'Written', value: [3270000, 'Canada'] });
  await waitFor(() => expect(setDataMask).toHaveBeenCalledTimes(1));
  expect(setDataMask.mock.calls[0][0].extraFormData.filters).toEqual([
    { col: 'client_country', op: 'IN', val: ['Canada'] },
  ]);
});

test('clicking one part of a split bar filters by the bar and the part, and again clears it', async () => {
  const setDataMask = jest.fn();
  const props = {
    ...defaultProps,
    emitCrossFilters: true,
    setDataMask,
    isSplitBar: true,
    groupby: ['line'],
    labelMap: { Property: ['Property'] },
    formData: {
      ...defaultFormData,
      orientation: OrientationType.Horizontal,
    },
    xAxis: { label: 'Broker', column: 'broker', type: AxisType.Category },
  };
  const event = { seriesName: 'Property', value: [5, 'Lumen'] };
  const { rerender } = render(<EchartsTimeseries {...props} />);
  clickLatestChart(event);
  await waitFor(() => expect(setDataMask).toHaveBeenCalledTimes(1));
  const [{ extraFormData, filterState }] = setDataMask.mock.calls[0];
  expect(extraFormData.filters).toEqual([
    { col: 'broker', op: 'IN', val: ['Lumen'] },
    { col: 'line', op: 'IN', val: ['Property'] },
  ]);
  expect(filterState.selectedValues).toEqual(['Lumen', 'Property']);

  rerender(
    <EchartsTimeseries
      {...props}
      selectedValues={{ [-1]: 'Lumen', [-2]: 'Property' }}
    />,
  );
  clickLatestChart(event);
  await waitFor(() => expect(setDataMask).toHaveBeenCalledTimes(2));
  expect(setDataMask.mock.calls[1][0].extraFormData).toEqual({});
});
