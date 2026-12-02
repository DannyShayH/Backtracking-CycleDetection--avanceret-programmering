package backtracking;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.lang.reflect.Array;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class MazeServer {

    private static final int PORT = 7079;

    public static void main(String[] args) throws IOException {
        // Only allow connections from your own computer.
        HttpServer server = HttpServer.create(
                new InetSocketAddress("127.0.0.1", PORT),
                0
        );

        server.createContext("/api/journey", MazeServer::handleJourney);

        server.start();

        System.out.println(
                "Maze server is running at http://127.0.0.1:"
                        + PORT
                        + "/api/journey"
        );

        System.out.println(
                "Keep this program running while using the frontend."
        );
    }

    private static void handleJourney(HttpExchange exchange)
            throws IOException {

        // Allow the local Vite frontend to read the response.
        String origin = exchange.getRequestHeaders().getFirst("Origin");

        if (origin != null &&
                origin.matches(
                        "https?://(localhost|127\\.0\\.0\\.1)(:[0-9]+)?"
                )) {

            exchange.getResponseHeaders().set(
                    "Access-Control-Allow-Origin",
                    origin
            );

            exchange.getResponseHeaders().set(
                    "Vary",
                    "Origin"
            );
        }

        if (!exchange.getRequestMethod().equals("GET")) {
            exchange.sendResponseHeaders(405, -1);
            exchange.close();
            return;
        }

        try {
            long timeInNanoseconds;

            // Run and time YOUR existing Java method.
            //
            // Synchronizing prevents two requests from using Main.path
            // at the same time.
            synchronized (Main.class) {
                long startTime = System.nanoTime();

                Main.solveMaze(0, 0);

                long endTime = System.nanoTime();

                timeInNanoseconds = endTime - startTime;
            }

            // Generate animation steps separately, using the same maze
            // and the same down, right, up, left search order.
            Journey journey = new Journey();

            journey.explore(0, 0, "");

            Map<String, Object> responseData = new LinkedHashMap<>();

            responseData.put("maze", Main.maze);
            responseData.put("events", journey.events);
            responseData.put("routes", journey.routes);
            responseData.put(
                    "timeInNanoseconds",
                    timeInNanoseconds
            );

            byte[] response = toJson(responseData)
                    .getBytes(StandardCharsets.UTF_8);

            exchange.getResponseHeaders().set(
                    "Content-Type",
                    "application/json; charset=utf-8"
            );

            exchange.getResponseHeaders().set(
                    "Cache-Control",
                    "no-store"
            );

            exchange.sendResponseHeaders(200, response.length);

            try (OutputStream output = exchange.getResponseBody()) {
                output.write(response);
            }

        } catch (IOException exception) {
            // The browser may close the connection during a refresh
            // or while a request is being cancelled.
            System.out.println(
                    "The frontend closed the connection before the response finished."
            );

        } catch (Exception exception) {
            exception.printStackTrace();

            byte[] response = (
                    "{\"error\":\"The Java maze could not be calculated.\"}"
            ).getBytes(StandardCharsets.UTF_8);

            exchange.getResponseHeaders().set(
                    "Content-Type",
                    "application/json; charset=utf-8"
            );

            exchange.sendResponseHeaders(500, response.length);

            try (OutputStream output = exchange.getResponseBody()) {
                output.write(response);
            }
        }
    }

    private static class Journey {

        private final int size = Main.N;

        // Separate path used only for creating the animation.
        private final int[][] animationPath = new int[size][size];

        private final List<int[]> currentPath = new ArrayList<>();

        private final List<Object> events = new ArrayList<>();

        private final List<Object> routes = new ArrayList<>();

        // Same direction order as Main.solveMaze().
        private final int[][] directions = {
                {1, 0},   // Down
                {0, 1},   // Right
                {-1, 0},  // Up
                {0, -1}   // Left
        };

        private final String[] directionNames = {
                "down",
                "right",
                "up",
                "left"
        };

        private void saveEvent(
                String type,
                int row,
                int col,
                int codeLine,
                String message
        ) {
            Map<String, Object> event = new LinkedHashMap<>();

            event.put("type", type);
            event.put("row", row);
            event.put("col", col);
            event.put("codeLine", codeLine);
            event.put("message", message);
            event.put("path", copyPath());
            event.put("foundRoutes", routes.size());

            events.add(event);
        }

        private List<int[]> copyPath() {
            List<int[]> copy = new ArrayList<>();

            for (int[] position : currentPath) {
                copy.add(position.clone());
            }

            return copy;
        }

        private void explore(int row, int col, String direction) {

            boolean outsideMaze =
                    row < 0 ||
                            row >= size ||
                            col < 0 ||
                            col >= size;

            boolean isWall =
                    !outsideMaze &&
                            Main.maze[row][col] == 0;

            boolean alreadyOnPath =
                    !outsideMaze &&
                            animationPath[row][col] == 1;

            if (outsideMaze || isWall || alreadyOnPath) {
                String message;

                if (outsideMaze) {
                    message =
                            "Oops! Going " + direction +
                                    " would take Pip outside the garden." +
                                    " Let's try another way.";

                } else if (isWall) {
                    message =
                            "A hedge blocks the way " + direction +
                                    ". Pip needs to try a different direction.";

                } else {
                    message =
                            "Pip is already on that part of the trail." +
                                    " Going there again would create a loop.";
                }

                saveEvent("blocked", row, col, 0, message);
                return;
            }

            animationPath[row][col] = 1;
            currentPath.add(new int[]{row, col});

            String visitMessage;

            if (row == 0 && col == 0) {
                visitMessage =
                        "Meet Pip! We start at the little house " +
                                "and search for the star.";
            } else {
                visitMessage =
                        "Pip walks " + direction +
                                " to row " + row +
                                ", column " + col +
                                ", leaving a glowing trail.";
            }

            saveEvent("visit", row, col, 4, visitMessage);

            // Reached the bottom-right corner.
            if (row == size - 1 && col == size - 1) {

                routes.add(copyPath());

                saveEvent(
                        "found",
                        row,
                        col,
                        7,
                        "Hooray! Pip found route " + routes.size() +
                                "! Now let's go back and look for more."
                );

                animationPath[row][col] = 0;
                currentPath.remove(currentPath.size() - 1);

                saveEvent(
                        "backtrack",
                        row,
                        col,
                        14,
                        "The route has been saved. Pip steps back " +
                                "to look for another way."
                );

                return;
            }

            for (int i = 0; i < directions.length; i++) {
                String nextDirection = directionNames[i];

                saveEvent(
                        "try",
                        row,
                        col,
                        9 + i,
                        "Pip looks " + nextDirection +
                                " to see if there is a way forward."
                );

                int nextRow = row + directions[i][0];
                int nextCol = col + directions[i][1];

                explore(nextRow, nextCol, nextDirection);
            }

            animationPath[row][col] = 0;
            currentPath.remove(currentPath.size() - 1);

            String message;

            if (currentPath.isEmpty()) {
                message =
                        "Pip has explored every possibility. " +
                                "The adventure is complete!";
            } else {
                message =
                        "There are no more ways to explore here. " +
                                "Pip follows the trail back one step.";
            }

            saveEvent("backtrack", row, col, 14, message);
        }
    }

    // Converts the maze, paths and events to JSON for React.
    private static String toJson(Object value) {

        if (value == null) {
            return "null";
        }

        if (value instanceof String text) {
            StringBuilder result = new StringBuilder("\"");

            for (int i = 0; i < text.length(); i++) {
                char character = text.charAt(i);

                switch (character) {
                    case '"' -> result.append("\\\"");
                    case '\\' -> result.append("\\\\");
                    case '\n' -> result.append("\\n");
                    case '\r' -> result.append("\\r");
                    case '\t' -> result.append("\\t");

                    default -> {
                        if (character < 32) {
                            result.append(
                                    String.format(
                                            "\\u%04x",
                                            (int) character
                                    )
                            );
                        } else {
                            result.append(character);
                        }
                    }
                }
            }

            return result.append("\"").toString();
        }

        if (value instanceof Number || value instanceof Boolean) {
            return value.toString();
        }

        if (value instanceof Map<?, ?> map) {
            StringBuilder result = new StringBuilder("{");
            boolean first = true;

            for (Map.Entry<?, ?> entry : map.entrySet()) {
                if (!first) {
                    result.append(",");
                }

                first = false;

                result.append(toJson(entry.getKey().toString()));
                result.append(":");
                result.append(toJson(entry.getValue()));
            }

            return result.append("}").toString();
        }

        if (value instanceof Iterable<?> items) {
            StringBuilder result = new StringBuilder("[");
            boolean first = true;

            for (Object item : items) {
                if (!first) {
                    result.append(",");
                }

                first = false;
                result.append(toJson(item));
            }

            return result.append("]").toString();
        }

        if (value.getClass().isArray()) {
            StringBuilder result = new StringBuilder("[");

            int length = Array.getLength(value);

            for (int i = 0; i < length; i++) {
                if (i > 0) {
                    result.append(",");
                }

                result.append(toJson(Array.get(value, i)));
            }

            return result.append("]").toString();
        }

        throw new IllegalArgumentException(
                "Unsupported JSON value: " + value.getClass()
        );
    }
}