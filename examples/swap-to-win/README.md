# Swap to Win

USACO 2026 Third Contest, Bronze division, problem 3.

- Problem statement: https://usaco.org/index.php?page=viewproblem2&cpid=1589
- Code: [solution.cpp](solution.cpp) (C++)
- Explanation and code by [Stefan Dascalescu](https://stefdasca.ro/): https://usaco-solutions.com/bronze/26third-bronze-swaptowin/

The explanation below (converted from HTML to Markdown) and `solution.cpp` (unchanged) come from [USACO Solutions](https://usaco-solutions.com/), which permits reuse with attribution to the original author. This repository's license does not cover them.

## Explanation

We must turn $s_1$ into $t$ using at most $2M$ operations: a swap of two characters inside one string, or a swap of the $k$-th characters of two strings. The plan is to fix the columns of $s_1$ from left to right, paying at most two operations per column.

Both operations preserve the multiset of all $NM$ characters, so the solvability guarantee implies that this multiset contains, for every letter, at least as many copies as $t$ requires. The strings $s_2,\dots,s_N$ thus form a freely rearrangeable pool: a type-1 swap can move any of their characters to any column of its row, and a type-2 swap can then lift it into $s_1$. Every letter we need is therefore reachable --- either inside $s_1$ to the right of the current column, or in some other string.

Therefore, we scan $i=1,\dots,M$; once column $i$ of $s_1$ matches $t[i]$, never touch it again. If $s_1[i]\neq t[i]$, first search $s_1[i+1..M]$ for the letter $t[i]$: a copy found at position $j$ costs only one type-1 swap of $i$ and $j$, the cheapest option.

Otherwise the letter must come from another row. Keep, for each of the 26 letters, a list of positions in rows $2..N$ where it may occur. Entries go stale as characters move, so discard the top entry while the character stored there no longer matches the letter. Once a genuine position $(r,c)$ with $s_r[c]=t[i]$ is found, swap columns $c$ and $i$ inside row $r$ (type 1) to bring the letter to column $i$, then swap the $i$-th characters of rows $1$ and $r$ (type 2). Neither operation touches columns $\lt i$ of $s_1$, so previously fixed columns stay correct. Each column costs at most two operations, giving at most $2M$ in total.

### Why It Never Gets Stuck

$\textit{Invariant:}$ before fixing column $i$, the characters of rows $2..N$ together with the suffix $s_1[i..M]$ contain, for each letter, at least as many copies as $t[i..M]$ requires. This holds initially by the counting observation above. Fixing column $i$ locks exactly one copy of $t[i]$ into $s_1[i]$, while the displaced character either stays inside the suffix of $s_1$ (first case) or lands in row $r\ge 2$ (second case) --- so it remains in the pool. The invariant is preserved, and the letter $t[i]$ is always found; when $N=1$, the first case always applies.

Each operation appends $O(1)$ entries to the position lists, and every discarded stale entry is paid for by the operation that created it (an $\textit{amortized}$ argument: each entry is created once and destroyed at most once). One test therefore runs in $O(NM)$ time and memory --- easily fast enough for $N,M\le 1000$ and $T\le 10$.
