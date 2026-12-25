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
import { spaceMonthLabels } from '../../src/utils/axisLabels';

const months = Array.from({ length: 12 }, (_, month) =>
  Date.UTC(2024, month, 1),
);
const format = (value: number) =>
  new Date(value).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
const labels = (width: number, timeGrain = 'P1M') => {
  const formatter = spaceMonthLabels(format, { width, timeGrain, months });
  return months.map(month => formatter(month)).filter(Boolean);
};

test('a narrow chart labels months at even gaps', () => {
  expect(labels(380)).toEqual(['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov']);
  expect(labels(280)).toEqual(['Jan', 'Apr', 'Jul', 'Oct']);
});

test('wide charts and other time grains keep every label', () => {
  expect(labels(800)).toHaveLength(12);
  expect(labels(380, 'P1D')).toHaveLength(12);
});
