# Photoshoot

USACO 2026 First Contest, Bronze division, problem 3.

- Problem statement: https://usaco.org/index.php?page=viewproblem2&cpid=1541
- Code: [solution.cpp](solution.cpp) (C++)
- Explanation and code by [Stefan Dascalescu](https://stefdasca.ro/): https://usaco-solutions.com/bronze/26first-bronze-photoshoot/

The explanation below (converted from HTML to Markdown) and `solution.cpp` (unchanged) come from [USACO Solutions](https://usaco-solutions.com/), which permits reuse with attribution to the original author. This repository's license does not cover them.

## Explanation

The idea is to keep track of the beauty of each individual cell, and also the beauty of every possible $K \times K$ photo area. We don’t recompute everything from scratch after each update, instead we only update the photo areas that are actually affected by the changed cell. Since (N) is at most about 500, directly storing a grid of size $(N-K+1) \times (N-K+1)$ for the square sums is totally fine.

Whenever a query changes the value of cell $(r, c)$, we find how much the beauty changed and then add that difference to every $K \times K$ square that contains that cell. A cell $(r, c)$ belongs to squares whose top-left corners are in ranges $[r-K+1, r]$ and $[c-K+1, c]$, clamped so they stay inside the grid. We update those squares, adjust their stored sum, and while doing that we also track the maximum value among all squares, which is our answer after each query.

Since one update only affects at most $K^2$ squares and $K \le N$, this runs fast enough for the constraints. Everything starts at zero and we just apply changes as queries come in, printing the current maximum beauty after each one.
