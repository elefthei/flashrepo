#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

long long square_sums[506][506];
long long beauty[506][506];

void solve() {
    int N, K, Q;
    cin >> N >> K;

    cin >> Q;
    long long globalMax = 0;

    while (Q--) {
        int r, c;
        long long v;
        cin >> r >> c >> v;

        long long db = v - beauty[r][c];
        beauty[r][c] = v;

        int r_start = max(1, r - K + 1);
        int r_end = min(r, N - K + 1);
        int c_start = max(1, c - K + 1);
        int c_end = min(c, N - K + 1);

        for (int i = r_start; i <= r_end; ++i) {
            for (int j = c_start; j <= c_end; ++j) {
                square_sums[i][j] += db;
                if (square_sums[i][j] > globalMax) {
                    globalMax = square_sums[i][j];
                }
            }
        }

        cout << globalMax << "\n";
    }
}

int main() {

    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int t = 1;
    while (t--) {
        solve();
    }
    return 0;
}
