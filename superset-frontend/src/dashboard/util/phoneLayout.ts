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

import { useEffect, useState } from 'react';
import { GRID_COLUMN_COUNT } from './constants';
import { CHART_TYPE, COLUMN_TYPE } from './componentTypes';
import type { LayoutItem } from '../types';

export const PHONE_QUERY = '(max-width: 767px)';

// The layout of a dashboard is saved for a wide screen. On a phone every item takes the full
// width, and small tiles (a big number, usually) stand two in a row.
const SMALL_TILE_MAX_WIDTH = 4;
const SMALL_TILE_MAX_HEIGHT = 26;

export const isPhone = (): boolean =>
  window.matchMedia?.(PHONE_QUERY)?.matches ?? false;

export function useIsPhone(): boolean {
  const [phone, setPhone] = useState(isPhone);
  useEffect(() => {
    const query = window.matchMedia?.(PHONE_QUERY);
    if (!query?.addEventListener) return undefined;
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return phone;
}

/**
 * Without this tag a phone draws the page about 980px wide and shrinks it to fit.
 * The minimum scale stops it zooming out, and so moving the page under the finger, when a
 * tooltip sticks out past the edge for a moment. Zooming in still works.
 * Returns a function that takes the tag away again.
 */
export function addViewportMeta(): () => void {
  if (document.querySelector('meta[name="viewport"]')) return () => {};
  const meta = document.createElement('meta');
  meta.name = 'viewport';
  meta.content = 'width=device-width, initial-scale=1, minimum-scale=1';
  document.head.appendChild(meta);
  return () => meta.remove();
}

const isSmallTile = (item?: LayoutItem): boolean =>
  item?.type === CHART_TYPE &&
  (item.meta.width ?? GRID_COLUMN_COUNT) <= SMALL_TILE_MAX_WIDTH &&
  (item.meta.height ?? Infinity) <= SMALL_TILE_MAX_HEIGHT;

/** How many of the 12 grid columns a chart takes on a phone. */
export function getPhoneColumns(
  component: LayoutItem,
  parentComponent: LayoutItem,
  getComponentById: (id?: string) => LayoutItem | undefined,
): number {
  if (parentComponent.type === COLUMN_TYPE || !isSmallTile(component)) {
    return GRID_COLUMN_COUNT;
  }
  // Only small tiles next to each other can share a line.
  const siblings = parentComponent.children ?? [];
  const small = (id?: string) => isSmallTile(getComponentById(id));
  const at = siblings.indexOf(component.id);
  let first = at;
  while (first > 0 && small(siblings[first - 1])) first -= 1;
  let last = at;
  while (last < siblings.length - 1 && small(siblings[last + 1])) last += 1;
  const isOdd = (last - first + 1) % 2 === 1;
  // With an odd number the first tile takes a whole line, so no gap is left at the end.
  return isOdd && at === first ? GRID_COLUMN_COUNT : GRID_COLUMN_COUNT / 2;
}
