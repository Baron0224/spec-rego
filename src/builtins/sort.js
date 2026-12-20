// L046-sort: sort. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinSort (topdown/aggregates.go) answers the elements of an array or a set as an array in OPA's
// total order (ast.Compare: null < boolean < number < string < array < object < set, then within the type),
// which is core/value.js's compare(). Equal elements keep their iteration order (an array's order; a set's
// elements are already unique by value), as Go's sort leaves equal elements in the order its insertion passes
// meet them. An operand that is no array or set is `sort: operand 1 must be one of {array, set} but got
// <type>`, thrown for the evaluator's strictness handling (DESIGN.md "Builtin errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, compare, isArray, isSet } from '../core/value.js';

function sort([value]) {
  if (isArray(value)) return arrayOf([...value].sort(compare));
  if (isSet(value)) return arrayOf([...value.values()].sort(compare));
  throw operandTypeError('sort', 1, value, 'array', 'set');
}

defineBuiltin('sort', { fn: sort });
