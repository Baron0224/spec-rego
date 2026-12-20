# L043-count: count

`count` over arrays, objects, sets and strings, as OPA v1.23.0's builtinCount: an array's
length, an object's or a set's size, and a string's length in code points, as Go counts runes
(`count("😀")` is 1, never 2 UTF-16 units). Any other operand is the type error `count: operand
1 must be one of {array, object, set, string} but got <type>`, thrown for the evaluator's
strictness handling. The leaf retires the evaluation core's stopgap `count`, which counted
UTF-16 units and never threw.
