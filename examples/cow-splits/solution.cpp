#include <iostream>
#include <vector>
#include <algorithm>
#include <string>

using namespace std;

void solve() {
    int n;
    cin >> n;
    string s;
    cin >> s;

    if (n % 2 == 1) {
        cout << -1 << '\n';
        return;
    }

    vector<int> ans(n * 3, 1);

    for (int i = 0; i < n / 2; i++) {
        int leftStart = i * 3;
        int rightStart = (i + n / 2) * 3;

        bool sameBlock = true;
        for (int k = 0; k < 3; k++) {
            if (s[leftStart + k] != s[rightStart + k]) {
                sameBlock = false;
                break;
            }
        }

        if (!sameBlock) {
            bool leftFirstTwo_eq_rightLastTwo = (s[leftStart] == s[rightStart + 1]) && (s[leftStart + 1] == s[rightStart + 2]);
            bool leftLastTwo_eq_rightFirstTwo = (s[leftStart + 1] == s[rightStart]) && (s[leftStart + 2] == s[rightStart + 1]);

            if (leftFirstTwo_eq_rightLastTwo) {
                ans[leftStart + 2] = 2;
                ans[rightStart] = 2;
            } 
            else if (leftLastTwo_eq_rightFirstTwo) {
                ans[leftStart] = 2;
                ans[rightStart + 2]= 2;
            }
        }
    }

    cout << *max_element(ans.begin(), ans.end()) << '\n';
    for (int i = 0; i < n * 3; i++) {
        cout << ans[i];
        if (i + 1 < n * 3) {
            cout << " ";
        }
        else {
            cout << '\n';
        }
    }
}

int main() {

    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int t, x;
    cin >> t >> x; 

    while (t--) {
        solve();
    }
    return 0;
}
