#include <iostream>
#include <algorithm>

using namespace std;

const int MAX_N = 20;

int moove_count[MAX_N + 1][MAX_N + 1][MAX_N + 1];

int m_positions[MAX_N + 1];
int o_positions[MAX_N + 1];

void solve() {
    int n, k;
    cin >> n >> k;

    for (int i = 0; i < k; i++) {
        int x, y, z;
        cin >> x >> y >> z;

        if (y > z) {
            swap(y, z);
        }

        moove_count[x][y][z]++;
    }

    int maximum_score = -1;
    int board_count = 0;

    int total_boards = (1 << n);

    for (int mask = 0; mask < total_boards; mask++) {
        int m_count = 0;
        int o_count = 0;

        for (int i = 1; i <= n; i++) {
            if (mask & (1 << (i - 1))) {
                m_positions[++m_count] = i;
            }
            else {
                o_positions[++o_count] = i;
            }
        }

        int score = 0;

        for (int i = 1; i <= m_count; i++) {
            int x = m_positions[i];

            for (int j = 1; j <= o_count; j++) {
                for (int l = j + 1; l <= o_count; l++) {
                    int y = o_positions[j];
                    int z = o_positions[l];

                    score += moove_count[x][y][z];
                }
            }
        }

        if (score > maximum_score) {
            maximum_score = score;
            board_count = 1;
        }
        else if (score == maximum_score) {
            board_count++;
        }
    }

    cout << maximum_score << " " << board_count << "\n";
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
