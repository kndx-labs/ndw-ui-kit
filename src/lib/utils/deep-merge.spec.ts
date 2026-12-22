import {describe, expect, it} from 'vitest';
import {deepMerge} from './deep-merge';

describe('deepMerge', () => {
  it('merges nested partial values and preserves defaults for undefined', () => {
    const target = {a: {first: '1', second: '2'}, b: '3'};

    expect(deepMerge(target, {a: {first: 'X'}})).toEqual({a: {first: 'X', second: '2'}, b: '3'});
    expect(deepMerge(target, {a: {first: ''}})).toEqual({a: {first: '', second: '2'}, b: '3'});
    expect(deepMerge(target, {a: {first: undefined}, b: undefined})).toEqual(target);
    expect(deepMerge(target, {})).not.toBe(target);
  });
});
