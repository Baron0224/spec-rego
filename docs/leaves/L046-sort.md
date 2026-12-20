# L046-sort: sort

`sort` over arrays and sets, as OPA v1.23.0's builtinSort: the elements as an array in OPA's
total order (null < boolean < number < string < array < object < set, then within the type,
arrays element by element then by length, objects pair by pair over sorted keys, sets element
by element over sorted elements). Equal elements keep their iteration order; a set's elements
are already unique by value, so `sort({3.5, 3.50, 1})` is `[1, 3.5]`. An operand that is no array
or set is `sort: operand 1 must be one of {array, set} but got <type>`, thrown for the
evaluator's strictness handling.
