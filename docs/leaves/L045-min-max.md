# L045-min-max: max, min

`max` and `min` over arrays and sets, as OPA v1.23.0's builtinMax and builtinMin: the greatest
or least element under OPA's total order (null < boolean < number < string < array < object <
set, then within the type), the element itself standing, spelling and all, the first of equals
in iteration order. An empty array or set is undefined. An operand that is no array or set is
`max: operand 1 must be one of {array, set} but got <type>`, thrown for the evaluator's
strictness handling.
