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

import { act, renderHook } from '@testing-library/react-hooks';
import type { LayoutItem } from '../types';
import { addViewportMeta, getPhoneColumns, useIsPhone } from './phoneLayout';

const chart = (id: string, width: number, height = 24) =>
  ({
    id,
    type: 'CHART',
    children: [],
    meta: { width, height },
  }) as any as LayoutItem;

const columnsOf = (charts: LayoutItem[], type = 'ROW') => {
  const parent = {
    id: 'P',
    type,
    children: charts.map(({ id }) => id),
    meta: {},
  };
  const find = (id?: string) => charts.find(item => item.id === id);
  return charts.map(item =>
    getPhoneColumns(item, parent as any as LayoutItem, find),
  );
};

test('small tiles stand two in a row', () => {
  expect(columnsOf(['a', 'b', 'c', 'd'].map(id => chart(id, 2)))).toEqual([
    6, 6, 6, 6,
  ]);
});

test('the first of an odd number of small tiles takes the whole line', () => {
  expect(columnsOf([chart('a', 4), chart('b', 2), chart('c', 2)])).toEqual([
    12, 6, 6,
  ]);
});

test('wide and tall charts take the whole line and split the tiles around them', () => {
  expect(
    columnsOf([
      chart('a', 2),
      chart('b', 2),
      chart('c', 8),
      chart('d', 4, 54),
      chart('e', 2),
    ]),
  ).toEqual([6, 6, 12, 12, 12]);
});

test('charts stacked in a column take the whole line', () => {
  expect(columnsOf([chart('a', 2), chart('b', 2)], 'COLUMN')).toEqual([12, 12]);
});

test('the viewport tag is added once and removed again', () => {
  const tags = () => document.querySelectorAll('meta[name="viewport"]').length;
  const remove = addViewportMeta();
  addViewportMeta()();
  expect(tags()).toBe(1);
  remove();
  expect(tags()).toBe(0);
});

test('useIsPhone follows the width of the screen', () => {
  const original = window.matchMedia;
  let onChange = () => {};
  const query = {
    matches: false,
    addEventListener: (_: string, listener: () => void) => {
      onChange = listener;
    },
    removeEventListener: jest.fn(),
  };
  window.matchMedia = (() => query) as any;
  const { result, unmount } = renderHook(() => useIsPhone());
  expect(result.current).toBe(false);
  query.matches = true;
  act(() => onChange());
  expect(result.current).toBe(true);
  unmount();
  expect(query.removeEventListener).toHaveBeenCalled();
  window.matchMedia = original;
});
