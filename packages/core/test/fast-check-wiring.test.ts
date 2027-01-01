import { array, assert, integer, property } from 'fast-check';
import { describe, expect, it } from 'vitest';

describe('fast-check wiring', () => {
  it('executes a property against arbitrary integer arrays', () => {
    assert(
      property(array(integer()), (values) => {
        const reversedTwice = [...values].reverse().reverse();
        expect(reversedTwice).toEqual(values);
      }),
    );
  });
});
