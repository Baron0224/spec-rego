// L043-count: count over arrays, objects, sets and strings (code points). Its row is in DESIGN.md "Leaves".
//
// OPA's builtinCount (topdown/aggregates.go): an array's length, an object's or a set's size, and a string's
// length in runes (utf8.RuneCountInString), which here is code points: a JS string iterates by code point, so
// an astral character counts once, never as two UTF-16 units. Any other operand is OPA's type error
// `count: operand 1 must be one of {array, object, set, string} but got <type>`, thrown for the evaluator to
// make fatal or not by strictness (DESIGN.md "Builtin errors").
//
// L005-eval answers this name inside the evaluator (eval/eval/builtins.js SIMPLE_BUILTINS) as a stopgap that
// counts UTF-16 units and never throws; this module retires the name there, so the evaluator's builtin-table
// path calls the function below.

import { SIMPLE_BUILTINS } from '../eval/eval/builtins.js';
import { num } from '../core/number.js';
import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isArray, isObject, isSet, isString } from '../core/value.js';

SIMPLE_BUILTINS.delete('count');

function count([value]) {
  if (isString(value)) return num(BigInt([...value].length));
  if (isArray(value)) return num(BigInt(value.length));
  if (isObject(value) || isSet(value)) return num(BigInt(value.size));
  throw operandTypeError('count', 1, value, 'array', 'object', 'set', 'string');
}

defineBuiltin('count', { fn: count });
