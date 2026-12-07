#include <iostream>
#include <vector>
#include <string>

using namespace std;

const int MAX_N = 1000;
const int MAX_M = 1000;

struct Operation {
    int type;
    int a;
    int b;
    int c;
};

string s[MAX_N + 1];
vector<pair<int, int>> positions[26];
vector<Operation> operations;

void add_position(int row, int column) {
    int letter = s[row][column] - 'a';
    positions[letter].push_back({row, column});
}

void solve() {
    int n, m;
    cin >> n >> m;

    string t;
    cin >> t;

    for (int i = 1; i <= n; i++) {
        cin >> s[i];
    }

    for (int c = 0; c < 26; c++) {
        positions[c].clear();
    }

    operations.clear();

    for (int row = 2; row <= n; row++) {
        for (int column = 0; column < m; column++) {
            add_position(row, column);
        }
    }

    for (int i = 0; i < m; i++) {
        if (s[1][i] == t[i]) {
            continue;
        }

        int found = -1;

        for (int j = i + 1; j < m; j++) {
            if (s[1][j] == t[i]) {
                found = j;
                break;
            }
        }

        if (found != -1) {
            operations.push_back({1, 1, i + 1, found + 1});

            swap(s[1][i], s[1][found]);

            continue;
        }

        int letter = t[i] - 'a';

        while (true) {
            int row = positions[letter].back().first;
            int column = positions[letter].back().second;

            if (s[row][column] == t[i]) {
                break;
            }

            positions[letter].pop_back();
        }

        int row = positions[letter].back().first;
        int column = positions[letter].back().second;

        if (column != i) {
            operations.push_back({1, row, column + 1, i + 1});

            swap(s[row][column], s[row][i]);

            add_position(row, column);
            add_position(row, i);
        }

        operations.push_back({2, 1, row, i + 1});

        swap(s[1][i], s[row][i]);

        add_position(row, i);
    }

    cout << operations.size() << "\n";

    for (Operation op : operations) {
        cout << op.type << " "
             << op.a << " "
             << op.b << " "
             << op.c << "\n";
    }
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
