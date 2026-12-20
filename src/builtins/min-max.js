// L045-min-max: max, min over arrays and sets. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinMax and builtinMin (topdown/aggregates.go) answer the greatest (least) element of an array or
// a set under OPA's total order (ast.Compare: null < boolean < number < string < array < object < set, then
// within the type), which is core/value.js's compare(). The element itself stands, so of equal values the
// first in iteration order (an array's order; a set's compare() order) is the one answered, spelling and
// all. An empty array or set is undefined, as OPA's aggregates have no element to answer with. An operand
// that is no array or set is `max: operand 1 must be one of {array, set} but got <type>`, thrown for the
// evaluator's strictness handling (DESIGN.md "Builtin errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { compare, isArray, isSet } from '../core/value.js';

// The extreme of `name`'s operand: `sign` 1 keeps a greater element, -1 a lesser one.
function extreme(name, sign) {
  return ([value]) => {
    let elements;
    if (isArray(value)) elements = value;
    else if (isSet(value)) elements = value.values();
    else throw operandTypeError(name, 1, value, 'array', 'set');
    let best;
    for (const element of elements) {
      if (best === undefined || compare(element, best) * sign > 0) best = element;
    }
    return best;
  };
}

defineBuiltin('max', { fn: extreme('max', 1) });
defineBuiltin('min', { fn: extreme('min', -1) });
