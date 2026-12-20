// L045-min-max: max, min over arrays and sets (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's.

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

test('max and min over arrays and sets', () => {
  assert.deepEqual(bound('x := max([1, 2, 3, 4])'), [4]);
  assert.deepEqual(bound('x := min([1, 2, 3, 4])'), [1]);
  assert.deepEqual(bound('x := max({1, 2, 3, 4})'), [4]);
  assert.deepEqual(bound('x := min({4, 2, 3})'), [2]);
  assert.deepEqual(bound('x := min([1, 2, 1, 3])'), [1]);
  assert.deepEqual(bound('x := min([3, -7, 0])'), [-7]);
  assert.deepEqual(bound('max([1, 9], x)'), [9]);
  assert.deepEqual(bound('x := max([5])'), [5]);
  assert.deepEqual(bound('x := max([1.5, 2.25, 2.5])'), [2.5]);
  assert.deepEqual(bound('x := min(["b", "a", "c"])'), ['a']);
  assert.deepEqual(bound('x := max([[1, 2], [1, 3]])'), [[1, 3]]);
  assert.deepEqual(bound('x := max([{"a": 1}, {"a": 2}])'), [{ a: 2 }]);
  assert.deepEqual(bound('x := max([{2}, {1, 5}])'), [[2]]);
  assert.deepEqual(bound('x := min([{2}, {1, 5}])'), [[1, 5]]);
});

test('the total order across types: null < boolean < number < string < array < object < set', () => {
  assert.deepEqual(bound('x := max([1, "a", null, true, [], {}])'), [{}]);
  assert.deepEqual(bound('x := max([{1}, {}])'), [[1]]);
  assert.deepEqual(bound('x := min([1, "a", null, false])'), [null]);
  assert.deepEqual(bound('x := max({1, "a", null})'), ['a']);
  assert.deepEqual(bound('x := min({1, "a", null})'), [null]);
  assert.deepEqual(bound('x := max([false, true])'), [true]);
  assert.deepEqual(bound('x := min([false, true])'), [false]);
  assert.deepEqual(bound('x := max([3, 3.5, 3.25, 3.4999])'), [3.5]);
  assert.deepEqual(bound('x := min([3, 3.5, 2.75, 2.7499])'), [2.7499]);
});

test('the element itself stands, spelling and all', () => {
  assert.equal(run('x := max([1.0, 0.5])'),
    '[{"bindings":{"x":1.0},"expressions":[{"text":"x := max([1.0, 0.5])","value":true}]}]');
  assert.equal(run('x := min([2.50, 3])'),
    '[{"bindings":{"x":2.50},"expressions":[{"text":"x := min([2.50, 3])","value":true}]}]');
});

test('empty collections are undefined', () => {
  assert.deepEqual(bound('x := max([])'), []);
  assert.deepEqual(bound('x := max(set())'), []);
  assert.deepEqual(bound('x := min([])'), []);
  assert.deepEqual(bound('x := min(set())'), []);
  const p = (module) => JSON.parse(rego({ modules: [module], query: 'data.test.p = x' }))
    .map((row) => row.bindings?.x);
  assert.deepEqual(p('package test\np := max([])\n'), []);
  assert.deepEqual(p('package test\np := max([1, 2])\n'), [2]);
  assert.deepEqual(bound('x := max(input.missing)'), []);
});

test('wrong operand types', () => {
  for (const [name, input, message] of [
    ['max', '{"v": "ab"}', 'max: operand 1 must be one of {array, set} but got string'],
    ['max', '{"v": 5}', 'max: operand 1 must be one of {array, set} but got number'],
    ['min', '{"v": null}', 'min: operand 1 must be one of {array, set} but got null'],
    ['min', '{"v": {"a": 1}}', 'min: operand 1 must be one of {array, set} but got object'],
    ['max', '{"v": true}', 'max: operand 1 must be one of {array, set} but got boolean'],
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
  // A statically known wrong type is the type checker's compile error, as in OPA.
  assert.equal(strictErr('x := max("ab")')?.code, 'rego_type_error');
});
