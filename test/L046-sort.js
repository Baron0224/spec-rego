// L046-sort: sort (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const run = (query) => rego({ query });
const bound = (query) => JSON.parse(run(query)).map((row) => row.bindings?.x);
const strictErr = (query) => {
  try {
    rego({ query, strict: true });
  } catch (err) {
    return err;
  }
  return null;
};

test('sort over arrays and sets', () => {
  assert.deepEqual(bound('x := sort([4, 3, 2, 1])'), [[1, 2, 3, 4]]);
  assert.deepEqual(bound('x := sort({1, 2, 3, 4})'), [[1, 2, 3, 4]]);
  assert.deepEqual(bound('x := sort([])'), [[]]);
  assert.deepEqual(bound('x := sort(set())'), [[]]);
  assert.deepEqual(bound('x := sort([5])'), [[5]]);
  assert.deepEqual(bound('sort([2, 1], x)'), [[1, 2]]);
  assert.deepEqual(bound('x := sort([2, 1, 2])'), [[1, 2, 2]]);
  assert.deepEqual(bound('x := sort([3.5, 3, 3.25, -2.5, 3.50, 1e0, 0.5])'),
    [[-2.5, 0.5, 1, 3, 3.25, 3.5, 3.5]]);
  assert.deepEqual(bound('x := sort({3.5, 3.50, 1})'), [[1, 3.5]]);
  assert.deepEqual(bound('x := sort(["b", "A", "a", "Z"])'), [['A', 'Z', 'a', 'b']]);
  assert.deepEqual(bound('x := sort(["é", "e"])'), [['e', 'é']]);
  assert.deepEqual(bound('x := sort([[2], [1, 5], [1]])'), [[[1], [1, 5], [2]]]);
  assert.deepEqual(bound('x := sort([{"b": 1}, {"a": 1}])'), [[{ a: 1 }, { b: 1 }]]);
});

test('the total order across types: null < boolean < number < string < array < object < set', () => {
  assert.deepEqual(bound('x := sort([{}, [], "a", 1, true, null, false])'),
    [[null, false, true, 1, 'a', [], {}]]);
  assert.deepEqual(bound('x := sort([{1}, {"a": 1}])'), [[{ a: 1 }, [1]]]);
  assert.deepEqual(bound('x := sort([{2}, {1, 5}, {1}])'), [[[1], [1, 5], [2]]]);
  assert.deepEqual(bound('x := sort([1.0, 1]) == [1, 1]'), [true]);
});

test('sort in rules and over comprehensions', () => {
  const p = (module, data) => JSON.parse(rego({ modules: [module], query: 'data.test.p = x', data }))
    .map((row) => row.bindings?.x);
  assert.deepEqual(p('package test\np := sort([3, 1, 2])\n'), [[1, 2, 3]]);
  assert.deepEqual(p('package test\np := sort([k | data.a[k]])\n', '{"a":{"b":1,"c":2}}'), [['b', 'c']]);
  assert.deepEqual(bound('x := sort(input.missing)'), []);
});

test('wrong operand types', () => {
  for (const [input, message] of [
    ['{"v": "ba"}', 'sort: operand 1 must be one of {array, set} but got string'],
    ['{"v": 5}', 'sort: operand 1 must be one of {array, set} but got number'],
    ['{"v": null}', 'sort: operand 1 must be one of {array, set} but got null'],
    ['{"v": {"a": 1}}', 'sort: operand 1 must be one of {array, set} but got object'],
    ['{"v": true}', 'sort: operand 1 must be one of {array, set} but got boolean'],
  ]) {
    let err = null;
    try {
      rego({ query: 'x := sort(input.v)', input, strict: true });
    } catch (e) {
      err = e;
    }
    assert.equal(err?.name, 'RegoError');
    assert.equal(err?.code, 'eval_type_error');
    assert.equal(err?.message, message);
    assert.deepEqual(JSON.parse(rego({ query: 'x := sort(input.v)', input })), []);
  }
  // A statically known wrong type is the type checker's compile error, as in OPA.
  assert.equal(strictErr('x := sort(5)')?.code, 'rego_type_error');
});
