#include <iostream>
#include <string>

using namespace std;

const long long MOD = 1000000007;

void solve() {
    string x;
    cin >> x;

    bool already_binary = true;

    for (int i = 0; i < (int)x.size(); i++) {
        if (x[i] != '0' && x[i] != '1') {
            already_binary = false;
        }
    }

    long long value = 0;
    long long half_value = 0;

    for (int i = 0; i < (int)x.size(); i++) {
        int digit = (x[i] - '0') % 2;

        value = (value * 2 + digit) % MOD;

        if (i + 1 < (int)x.size()) {
            half_value = (half_value * 2 + digit) % MOD;
        }
    }

    long long answer = value + half_value;

    if (!already_binary) {
        answer++;
    }

    answer %= MOD;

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
