#include <iostream>
#include <algorithm>

using namespace std;

const int MAX_N = 200000;

long long a[MAX_N + 1];
long long last_value[MAX_N + 1];

void solve() {
    int n;
    long long k;
    cin >> n >> k;

    for (int i = 1; i <= n; i++) {
        cin >> a[i];
    }

    if (k < 0) {
        k = -k;

        for (int i = 1; i <= n; i++) {
            a[i] = n + 1 - a[i];
        }
    }

    sort(a + 1, a + n + 1);

    for (int i = 0; i < k; i++) {
        last_value[i] = 0;
    }

    long long answer = 0;

    for (int i = 1; i <= n; i++) {
        long long value = a[i];
        int remainder = value % k;

        if (last_value[remainder] < value) {
            last_value[remainder] = value;
        }
        else {
            long long new_value = last_value[remainder] + k;

            answer += (new_value - value) / k;
            last_value[remainder] = new_value;
        }
    }

    cout << answer << "\n";
}

int main() {

    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int t;
    cin >> t;

    while (t--) {
        solve();
    }

    return 0;
}
