// L044-sum-product: sum, product (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const run = (query) => rego({ query });
const bound = (query) => JSON.parse(run(query)).map((row) => row.bindings?.x);
const holds = (query) => JSON.parse(run(query)).map((row) => row.bindings?.x);
const strictErr = (query) => {
  try {
    rego({ query, strict: true });
  } catch (err) {
    return err;
  }
  return null;
};

test('sum and product over arrays and sets', () => {
  assert.deepEqual(bound('x := sum([1, 2, 3, 4])'), [10]);
  assert.deepEqual(bound('x := sum({1, 2, 3, 4})'), [10]);
  assert.deepEqual(bound('x := product([1, 2, 3, 4])'), [24]);
  assert.deepEqual(bound('x := product({1, 2, 3, 4})'), [24]);
  assert.deepEqual(bound('sum([1, 2], x)'), [3]);
  assert.deepEqual(bound('product([2, 3], x)'), [6]);
  assert.deepEqual(bound('x := sum([-1, 1])'), [0]);
  assert.deepEqual(bound('x := product([-2, 3])'), [-6]);
  assert.deepEqual(bound('x := product([5, 0, 7])'), [0]);
  assert.deepEqual(bound('x := sum([1.5, 2.25])'), [3.75]);
  assert.deepEqual(bound('x := product([1.5, 2])'), [3]);
  assert.deepEqual(holds('x := sum([1, 2.5, -0.5]) == 3'), [true]);
  assert.deepEqual(holds('x := sum([0.1, 0.2]) == 0.3'), [true]);
  assert.deepEqual(holds('x := sum({0.1, 0.2}) == 0.3'), [true]);
  assert.deepEqual(holds('x := product([0.5, 0.5]) == 0.25'), [true]);
});

test('empty collections answer the identity', () => {
  assert.deepEqual(bound('x := sum([])'), [0]);
  assert.deepEqual(bound('x := sum(set())'), [0]);
  assert.deepEqual(bound('x := product([])'), [1]);
  assert.deepEqual(bound('x := product(set())'), [1]);
});

test('exact arithmetic: no float rounding', () => {
  assert.deepEqual(bound('x := sum([49649733057, 1])'), [49649733058]);
  assert.deepEqual(holds('x := sum([123456789012345678901234567890, 1]) == 123456789012345678901234567891'), [true]);
  assert.deepEqual(holds('x := product([123456789, 987654321]) == 121932631112635269'), [true]);
  assert.deepEqual(holds('x := sum([1e30, 1, -1e30]) == 1'), [true]);
  assert.deepEqual(holds('x := product([1e10, 1e10, 1e10]) == 1e30'), [true]);
  assert.deepEqual(holds('x := sum([9007199254740993, 1]) == 9007199254740994'), [true]);
});

test('sum and product in rules', () => {
  const p = (module) => JSON.parse(rego({ modules: [module], query: 'data.test.p = x' }))
    .map((row) => row.bindings?.x);
  assert.deepEqual(p('package test\np := sum([1, 2, 3])\n'), [6]);
  assert.deepEqual(p('package test\nq contains 2\nq contains 3\np := product(q)\n'), [6]);
});

test('wrong operand and element types', () => {
  for (const [name, input, message] of [
    ['sum', '{"v": "abc"}', 'sum: operand 1 must be one of {array, set} but got string'],
    ['sum', '{"v": 5}', 'sum: operand 1 must be one of {array, set} but got number'],
    ['product', '{"v": null}', 'product: operand 1 must be one of {array, set} but got null'],
    ['sum', '{"v": {"a": 1}}', 'sum: operand 1 must be one of {array, set} but got object'],
    ['sum', '{"v": [1, "a"]}', 'sum: operand 1 must be array of numbers but got array containing string'],
    ['product', '{"v": [true]}', 'product: operand 1 must be array of numbers but got array containing boolean'],
    ['product', '{"v": [[1]]}', 'product: operand 1 must be array of numbers but got array containing array'],
  ]) {
    let err = null;
    try {
      rego({ query: `x := ${name}(input.v)`, input, strict: true });
    } catch (e) {
      err = e;
    }
    assert.equal(err?.name, 'RegoError');
    assert.equal(err?.code, 'eval_type_error');
    assert.equal(err?.message, message);
    assert.deepEqual(JSON.parse(rego({ query: `x := ${name}(input.v)`, input })), []);
  }
  // A set with a non-number element, built where the type checker cannot see the element type.
  const setErr = (() => {
    try {
      rego({
        modules: ['package test\np := sum({1, input.v})\n'],
        query: 'data.test.p = x',
        input: '{"v": "a"}',
        strict: true,
      });
    } catch (e) {
      return e;
    }
    return null;
  })();
  assert.equal(setErr?.code, 'eval_type_error');
  assert.equal(setErr?.message, 'sum: operand 1 must be set of numbers but got set containing string');
  // A statically known wrong type is the type checker's compile error, as in OPA.
  assert.equal(strictErr('x := sum([1, "a"])')?.code, 'rego_type_error');
  assert.deepEqual(bound('x := sum(input.missing)'), []);
});
