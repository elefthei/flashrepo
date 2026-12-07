#include <iostream>
#include <vector>
#include <cmath>

using namespace std;

typedef long long ll;

void solve() {
    ll a, b, ca, cb, fa;
    cin >> a >> b >> ca >> cb >> fa;

    ll exchanges = b / cb;
    a += exchanges * ca;
    b %= cb;

    ll x = 0;
    if (a < fa) {
        ll need = fa - a;
        if (cb >= ca) {
            if (need % ca != 0) {
                x += cb * floor(need / ca);
                need -= ca * floor(need / ca);
            } 
            else {
                x += cb * (need / ca - 1);
                need -= ca * (need / ca - 1);
            }
            x += need - 1;
            x += cb - b;
        } 
        else {
            x += need - 1;
            x += cb - b;
        }
    }
    cout << x << '\n';
}

int main() {

    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int t = 1;
    cin >> t;

    while (t--) {
        solve();
    }
    return 0;
}
