# L044-sum-product: sum, product

`sum` and `product` over arrays and sets, as OPA v1.23.0's builtinSum and builtinProduct: the
elements fold with L038-arith's exact `add` and `multiply` from the identity, so `sum([])` is 0
and `product([])` is 1, an integer result is exact at any size, and a float result follows OPA's
64-bit big.Float path. A set folds in compare() order, an array in its own. An operand that is
no array or set is `sum: operand 1 must be one of {array, set} but got <type>`; an element that
is no number is `sum: operand 1 must be array of numbers but got array containing <type>` (the
set form likewise), the first such element in iteration order.
