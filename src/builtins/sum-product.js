// L044-sum-product: sum, product. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinSum and builtinProduct (topdown/aggregates.go) fold the elements of an array (in order) or a
// set (in compare() order, as OPA iterates one) with the arithmetic of topdown/arithmetic.go, starting from
// the identity: sum of an empty collection is 0, product of an empty collection is 1. The fold here is
// L038-arith's add and multiply, so a result keeps OPA's exactness and printed text (an integer sum stays an
// exact integer of any size; a float sum follows OPA's 64-bit big.Float path, never a JS double). An operand
// that is no array or set is `sum: operand 1 must be one of {array, set} but got <type>`; an element that is
// no number is `sum: operand 1 must be array of numbers but got array containing <type>` (likewise for a
// set), the first such element in iteration order. Both are thrown for the evaluator's strictness handling
// (DESIGN.md "Builtin errors").

import { num } from '../core/number.js';
import { operandElementError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isArray, isNumber, isSet } from '../core/value.js';
import { add, multiply } from './arith.js';

// The elements of `value` in OPA's iteration order, or the type error of `name`.
function elementsOf(name, value) {
  if (isArray(value)) return value;
  if (isSet(value)) return value.values();
  throw operandTypeError(name, 1, value, 'array', 'set');
}

// `name` folded over its operand with `combine` from `identity`.
function fold(name, identity, combine) {
  return ([value]) => {
    let result = identity;
    for (const element of elementsOf(name, value)) {
      if (!isNumber(element)) throw operandElementError(name, 1, value, element, 'number');
      result = combine(result, element);
    }
    return result;
  };
}

defineBuiltin('sum', { fn: fold('sum', num(0n), add) });
defineBuiltin('product', { fn: fold('product', num(1n), multiply) });
