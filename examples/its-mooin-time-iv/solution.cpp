#include <bits/stdc++.h>
using namespace std;
int main() {
    int t, k;
    cin >> t >> k;
    while (t--){
        if (k == 0){
            cout << "YES" << "\n";
        }
        else{
            int n;
            cin >> n;
            string s;
            cin >> s;
            vector<char> ans(n);
            int o = 0;
            for(int i = n - 1; i >= 0; i--){
                //odd number of o's
                //flip
                if (o % 2 == 1) { 
                    if (s[i] == 'O') {
                        ans[i] = 'M';
                    }
                    else
                        ans[i] = 'O';
                }
                else
                    ans[i] = s[i];

                if (ans[i] == 'O') {
                    o++;
                }
            }
            cout << "YES" << "\n";
            for (int i = 0; i < n; i++) {
                cout << ans[i];
            }
            cout << "\n";
        }

    }
}
