package backtracking;

public class Main {
    static final int N = 6;

    static int[][] maze = {
            {1, 0, 1, 1, 1, 0},
            {1, 1, 1, 0, 1, 0},
            {0, 0, 1, 0, 1, 1},
            {0, 1, 1, 1, 0, 1},
            {0, 1, 0, 0, 0, 1},
            {0, 1, 1, 1, 1, 1}
    };

    static int[][] path = new int[N][N];

    public static void main(String[] args) {
        if (solveMaze(0, 0)) {
            printPath();
        } else {
            System.out.println("Der er ikke fundet yderligere løsning");
        }
    }

    static boolean solveMaze(int row, int col) {

        if(row < 0 || row > N - 1 || col < 0 || col > N - 1 ||
                maze[row][col] == 0 || path[row][col] == 1){
            return false;
        }

        path[row][col] = 1;

        if(row == N - 1 && col == N -1){
            printPath();
            System.out.println();
            path[row][col] = 0;
            return false;
        }

        if(solveMaze(row + 1, col)) return true;
        if(solveMaze(row, col + 1)) return true;
        if(solveMaze(row - 1, col)) return true;
        if(solveMaze(row, col - 1)) return true;

        path[row][col] = 0;
        return false;
    }

    static void printPath() {
        for (int i = 0; i < N; i++) {
            for (int j = 0; j < N; j++) {
                System.out.print(path[i][j] + " ");
            }
            System.out.println();
        }
    }
}