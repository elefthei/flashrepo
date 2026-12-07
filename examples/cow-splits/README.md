# COW Splits

USACO 2026 First Contest, Bronze division, problem 2.

- Problem statement: https://usaco.org/index.php?page=viewproblem2&cpid=1540
- Code: [solution.cpp](solution.cpp) (C++)
- Explanation and code by [Stefan Dascalescu](https://stefdasca.ro/): https://usaco-solutions.com/bronze/26first-bronze-cowsplits/

The explanation below (converted from HTML to Markdown) and `solution.cpp` (unchanged) come from [USACO Solutions](https://usaco-solutions.com/), which permits reuse with attribution to the original author. This repository's license does not cover them.

## Explanation

We work with a string of length $3n$ made from the letters `C`, `O`, and `W`, grouped as $n$ blocks of length $3$. If $n$ is odd then the whole pairing idea breaks immediately — you need to match each block with another one, and with an odd number you will always have one unmatched, so the answer is just $-1$. In the original problem, if $n$ is even and $k = 1$, there is a simple $m = 3$ solution where you just take all `C` first, then all `O`, then all `W` (or the reverse if $k = 0$), and you’re done.

The more interesting case is $k = 0$ and $n$ even, which is what the code handles. The idea is to split the big string into $n$ blocks of length $3$, i.e. strings like `COW`, `OWC`, or `WCO`. Then we pair block $i$ with block $i + n/2$ for all $i$ in the first half. For each such pair of blocks, we check if they are identical; if they are, they can be handled in one operation. If they differ, then you can still always do it in two operations by matching overlapping 2-character pieces. Concretely, if the left block is $l$ and the right block is $r$:

- if $l[0..1] = r[1..2]$, then we take the last character of $l$ in the second operation and the first character of $r$ in the second operation,

- if $l[1..2] = r[0..1]$, then we take the first character of $l$ in the second operation and the last character of $r$ in the second operation.

So globally the answer is either `$1$` or `$2$` depending on whether any pair requires the second operation, and the output array marks which positions are used in which round.
