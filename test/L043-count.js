// L043-count: count over arrays, objects, sets and strings (code points) (DESIGN.md "Leaves"). Expected
// outcomes are OPA v1.23.0's.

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

test('count over arrays, objects, sets and strings', () => {
  assert.deepEqual(bound('x := count([1, 2, 3])'), [3]);
  assert.deepEqual(bound('x := count([])'), [0]);
  assert.deepEqual(bound('x := count({"a": 1, "b": 2})'), [2]);
  assert.deepEqual(bound('x := count({})'), [0]);
  assert.deepEqual(bound('x := count({1, 2, 2, 3})'), [3]);
  assert.deepEqual(bound('x := count(set())'), [0]);
  assert.deepEqual(bound('x := count("abcde")'), [5]);
  assert.deepEqual(bound('x := count("")'), [0]);
  assert.deepEqual(bound('x := count([[1], [2, 3]])'), [2]);
  assert.deepEqual(bound('count([1, 2], x)'), [2]);
  assert.deepEqual(bound('x := count({[1]: "a", [2]: "b"})'), [2]);
});

test('strings are counted in code points, as Go counts runes', () => {
  assert.deepEqual(bound('x := count("😀")'), [1]);
  assert.deepEqual(bound('x := count("😀a")'), [2]);
  assert.deepEqual(bound('x := count("日本語")'), [3]);
  assert.deepEqual(bound('x := count("héllo")'), [5]);
  assert.deepEqual(bound('x := count("e\\u0301")'), [2]);
  assert.deepEqual(bound('x := count("åäö")'), [3]);
  assert.deepEqual(bound('x := count("👨‍👩‍👧")'), [5]);
  assert.deepEqual(bound('x := [count("😀"), count("😀a"), count("日本語"), count("héllo")]'), [[1, 2, 3, 5]]);
});

test('count in rules and over virtual documents', () => {
  const p = (module, query = 'data.test.p = x') => JSON.parse(rego({ modules: [module], query }))
    .map((row) => row.bindings?.x);
  assert.deepEqual(p('package test\np := count([1, 2, 3, 4])\n'), [4]);
  assert.deepEqual(p('package test\nq contains 1\nq contains 2\np := count(q)\n'), [2]);
  assert.deepEqual(p('package test\np := 1\nq := 2\n', 'x := count(data.test)'), [2]);
  assert.deepEqual(bound('x := count(input.missing)'), []);
});

test('wrong operand types: strict throws, non-strict is undefined', () => {
  for (const [input, got] of [
    ['{"v": 5}', 'number'],
    ['{"v": null}', 'null'],
    ['{"v": true}', 'boolean'],
  ]) {
    let err = null;
    try {
      rego({ query: 'x := count(input.v)', input, strict: true });
    } catch (e) {
      err = e;
    }
    assert.equal(err?.name, 'RegoError');
    assert.equal(err?.code, 'eval_type_error');
    assert.equal(err?.message, `count: operand 1 must be one of {array, object, set, string} but got ${got}`);
    assert.deepEqual(JSON.parse(rego({ query: 'x := count(input.v)', input })), []);
  }
  // A statically known wrong type is the type checker's compile error, as in OPA.
  assert.equal(strictErr('x := count(5)')?.code, 'rego_type_error');
});
