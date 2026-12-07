#include <iostream>
#include <algorithm>

using namespace std;

const int MAX_N = 31;

long long cost[MAX_N + 1];

void solve() {
    int n, q;
    cin >> n >> q;

    int useful_n = min(n, MAX_N);

    for (int i = 1; i <= n; i++) {
        long long value;
        cin >> value;

        if (i <= useful_n) {
            cost[i] = value;
        }
    }

    for (int i = 2; i <= useful_n; i++) {
        cost[i] = min(cost[i], 2 * cost[i - 1]);
    }

    while (q--) {
        long long x;
        cin >> x;

        long long current_cost = 0;
        long long answer = (1LL << 62);

        for (int i = useful_n; i >= 1; i--) {
            long long take = x / (1LL << (i - 1));

            current_cost += take * cost[i];
            x -= take * (1LL << (i - 1));

            if (x == 0) {
                answer = min(answer, current_cost);
            }
            else {
                answer = min(answer, current_cost + cost[i]);
            }
        }

        cout << answer << "\n";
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
