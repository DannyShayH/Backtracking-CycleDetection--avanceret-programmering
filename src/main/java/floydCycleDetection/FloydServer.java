package floydCycleDetection;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static floydCycleDetection.FloydLinkedList.*;

/** A separate adapter: the student's FloydLinkedList and Main stay unchanged. */
public class FloydServer {
    private static final Map<String, List<String>> CODE = new LinkedHashMap<>();
    static {
        CODE.put("meeting", List.of("Node tortoise = head;", "Node hare = head;", "while (hare != null && hare.next != null) {", "    tortoise = tortoise.next;", "    hare = hare.next.next;", "    iteration++;", "    if (tortoise == hare) {", "        return tortoise;", "    }", "}", "return null;"));
        CODE.put("start", List.of("Node fromHead = head;", "Node fromMeeting = meeting;", "while (fromHead != fromMeeting) {", "    fromHead = fromHead.next;", "    fromMeeting = fromMeeting.next;", "    step++;", "}", "return fromHead;"));
        CODE.put("cycle", List.of("int length = 1;", "for (Node current = meeting.next;", "     current != meeting;", "     current = current.next) {", "    length++;", "}", "return length;"));
        CODE.put("tail", List.of("int count = 0;", "for (Node current = head;", "     current != cycleStart;", "     current = current.next) {", "    count++;", "}", "return count;"));
        CODE.put("set", List.of("Set<Node> visited = new HashSet<>();", "Node current = head;", "while (current != null) {", "    if (!visited.add(current)) {", "        return true;", "    }", "    current = current.next;", "}", "return false;"));
    }

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 7080), 0);
        server.createContext("/api/journey", e -> handle(e, false));
        server.createContext("/api/benchmark", e -> handle(e, true));
        server.start();
        System.out.println("Floyd server: http://127.0.0.1:7080/api/journey");
    }

    private static void handle(HttpExchange exchange, boolean benchmark) throws IOException {
        if (!"GET".equals(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(405, -1); exchange.close(); return;
        }
        int status = 200;
        Object result;
        try {
            if (benchmark) result = benchmark();
            else {
                Map<String, String> query = new HashMap<>();
                String raw = exchange.getRequestURI().getRawQuery();
                if (raw != null) for (String part : raw.split("&")) {
                    String[] pair = part.split("=", 2);
                    if (pair.length == 2) query.put(pair[0], pair[1]);
                }
                result = journey(query.getOrDefault("scenario", "cycle"),
                        Integer.parseInt(query.getOrDefault("size", "8")),
                        Integer.parseInt(query.getOrDefault("entry", "2")),
                        query.getOrDefault("method", "floyd"));
            }
        } catch (IllegalArgumentException ex) {
            status = 400; result = Map.of("error", ex.getMessage());
        } catch (Exception ex) {
            ex.printStackTrace(); status = 500; result = Map.of("error", "Java could not calculate the journey.");
        }
        byte[] bytes = json(result).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        try {
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
        } catch (IOException ex) {
            System.out.println("Frontend disconnected before the response finished.");
        } finally { exchange.close(); }
    }

    static Map<String, Object> journey(String scenario, int size, int entry, String method) {
        if (!List.of("floyd", "set").contains(method)) throw new IllegalArgumentException("Unknown method");
        String[] names;
        int cycleAt;
        switch (scenario) {
            case "cycle" -> { names = new String[]{"A", "B", "C", "D", "E"}; cycleAt = 2; }
            case "linear" -> { names = new String[]{"A", "B", "C", "D", "E", "F"}; cycleAt = -1; }
            case "empty" -> { names = new String[0]; cycleAt = -1; }
            case "self" -> { names = new String[]{"A"}; cycleAt = 0; }
            case "duplicate" -> { names = new String[]{"A", "B", "A"}; cycleAt = -1; }
            case "even" -> { names = new String[]{"Rum 0", "Rum 1", "Rum 2", "Rum 3"}; cycleAt = -1; }
            case "odd" -> { names = new String[]{"Rum 0", "Rum 1", "Rum 2"}; cycleAt = -1; }
            case "custom" -> {
                if (size < 1 || size > 18 || entry < -1 || entry >= size) throw new IllegalArgumentException("Use 1–18 rooms and a cycle entry between -1 and size - 1.");
                names = new String[size]; for (int i = 0; i < size; i++) names[i] = "Rum " + i;
                cycleAt = entry;
            }
            default -> throw new IllegalArgumentException("Unknown scenario");
        }
        Node[] nodes = new Node[names.length];
        for (int i = 0; i < nodes.length; i++) nodes[i] = new Node(names[i]);
        for (int i = 0; i + 1 < nodes.length; i++) nodes[i].next = nodes[i + 1];
        if (cycleAt >= 0) nodes[nodes.length - 1].next = nodes[cycleAt];
        Node head = nodes.length == 0 ? null : nodes[0];
        Map<String, Object> timings = new LinkedHashMap<>();
        long t = System.nanoTime();
        Node meeting = findMeetingPoint(head, false);
        timings.put("findMeetingPoint", System.nanoTime() - t);
        Node start = null; Integer length = null, tail = null;
        if (meeting != null) {
            t = System.nanoTime(); start = findCycleStart(head, meeting, false); timings.put("findCycleStart", System.nanoTime() - t);
            t = System.nanoTime(); length = cycleLength(meeting); timings.put("cycleLength", System.nanoTime() - t);
            t = System.nanoTime(); tail = tailLength(head, start); timings.put("tailLength", System.nanoTime() - t);
        }
        t = System.nanoTime(); boolean setResult = hasCycleWithHashSet(head); timings.put("hasCycleWithHashSet", System.nanoTime() - t);
        Trace trace = new Trace(nodes);
        Node tracedMeeting = null;
        if (method.equals("set")) trace.hashSet(head);
        else tracedMeeting = trace.floyd(head);
        if (setResult != (meeting != null) || (method.equals("floyd") && tracedMeeting != meeting)) throw new IllegalStateException("Trace disagrees with original algorithm");
        List<Object> graph = new ArrayList<>();
        for (int i = 0; i < nodes.length; i++) graph.add(Map.of("id", i, "name", names[i], "next", trace.id(nodes[i].next)));
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("nodes", graph); response.put("events", trace.events); response.put("code", CODE);
        response.put("timings", timings); response.put("method", method);
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("hasCycle", meeting != null); summary.put("meeting", trace.id(meeting)); summary.put("start", trace.id(start)); summary.put("cycleLength", length); summary.put("tailLength", tail);
        response.put("summary", summary); return response;
    }

    static List<Object> benchmark() {
        // Match Main.bigRoom: build once, time each algorithm separately, five runs.
        Node head = buildList(1_000_000, 400_000);
        List<Object> runs = new ArrayList<>();
        for (int run = 1; run <= 5; run++) {
            long t = System.nanoTime(); boolean floyd = hasCycle(head); long floydNs = System.nanoTime() - t;
            t = System.nanoTime(); boolean set = hasCycleWithHashSet(head); long setNs = System.nanoTime() - t;
            runs.add(Map.of("run", run, "floydNs", floydNs, "setNs", setNs, "floyd", floyd, "set", set));
        }
        return runs;
    }

    private static class Trace {
        final IdentityHashMap<Node, Integer> ids = new IdentityHashMap<>();
        final List<Object> events = new ArrayList<>();
        Node slow, fast, current;
        int iteration, count;
        final List<Integer> visited = new ArrayList<>();
        Trace(Node[] nodes) { for (int i = 0; i < nodes.length; i++) ids.put(nodes[i], i); }
        int id(Node n) { return n == null ? -1 : ids.get(n); }
        String name(Node n) { return n == null ? "null" : n.name + " [#" + id(n) + "]"; }
        void event(String phase, int line, String message) {
            Map<String, Object> e = new LinkedHashMap<>();
            e.put("phase", phase); e.put("line", line); e.put("message", message);
            e.put("slow", id(slow)); e.put("fast", id(fast)); e.put("current", id(current));
            e.put("iteration", iteration); e.put("count", count); e.put("visited", new ArrayList<>(visited)); events.add(e);
        }
        Node floyd(Node head) {
            slow = head; event("meeting", 0, "Tortoise starts at head.");
            fast = head; event("meeting", 1, "Hare starts at head. We only compare after moving.");
            while (true) {
                boolean canMove = fast != null && fast.next != null;
                event("meeting", 2, "Can hare move? " + canMove);
                if (!canMove) { event("meeting", 10, "Hare reached the end: no cycle."); return null; }
                slow = slow.next; event("meeting", 3, "Tortoise takes 1 hop → " + name(slow));
                fast = fast.next.next; event("meeting", 4, "Hare takes 2 hops → " + name(fast));
                iteration++; event("meeting", 5, "Completed iteration " + iteration);
                event("meeting", 6, "Same object? " + (slow == fast));
                if (slow == fast) break;
            }
            Node meeting = slow;
            event("meeting", 7, "Cycle detected. Meeting point: " + name(meeting));
            slow = head; event("start", 0, "fromHead starts at head; tortoise now represents fromHead.");
            fast = meeting; event("start", 1, "fromMeeting starts at meeting; hare now represents fromMeeting.");
            iteration = 0;
            while (true) {
                event("start", 2, "Different objects? " + (slow != fast));
                if (slow == fast) break;
                slow = slow.next; event("start", 3, "fromHead takes 1 hop → " + name(slow));
                fast = fast.next; event("start", 4, "fromMeeting takes 1 hop → " + name(fast));
                iteration++; event("start", 5, "Both pointers now move at the same speed. Step " + iteration);
            }
            Node start = slow; event("start", 7, "Cycle starts at " + name(start));
            slow = null; fast = null;
            count = 1; event("cycle", 0, "Count meeting room: length = 1.");
            current = meeting.next; event("cycle", 1, "Start one room after meeting → " + name(current));
            while (true) {
                event("cycle", 2, "Have we returned to meeting? " + (current == meeting));
                if (current == meeting) break;
                count++; event("cycle", 4, "Cycle length so far: " + count);
                current = current.next; event("cycle", 3, "Follow next → " + name(current));
            }
            event("cycle", 6, "Cycle length: " + count);
            count = 0; current = null; event("tail", 0, "Count starts at 0.");
            current = head; event("tail", 1, "Start counting from head.");
            while (true) {
                event("tail", 2, "At cycle start? " + (current == start));
                if (current == start) break;
                count++; event("tail", 4, "Tail length so far: " + count);
                current = current.next; event("tail", 3, "Follow next → " + name(current));
            }
            event("tail", 6, "Done. Tail length: " + count); return meeting;
        }
        void hashSet(Node head) {
            Set<Node> seen = new HashSet<>(); event("set", 0, "Create an empty logbook of node objects.");
            current = head; event("set", 1, "Start at head.");
            while (true) {
                event("set", 2, "current != null: " + (current != null));
                if (current == null) { event("set", 8, "Reached null. No cycle."); return; }
                boolean added = seen.add(current);
                if (added) visited.add(id(current));
                count = visited.size(); event("set", 3, name(current) + (added ? " added to logbook." : " is already in logbook!"));
                if (!added) { event("set", 4, "Same object seen twice: cycle detected."); return; }
                current = current.next; event("set", 6, "Follow next → " + name(current));
            }
        }
    }

    private static String json(Object value) {
        if (value == null) return "null";
        if (value instanceof String s) return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r").replace("\t", "\\t") + "\"";
        if (value instanceof Number || value instanceof Boolean) return value.toString();
        if (value instanceof Map<?, ?> map) {
            StringJoiner j = new StringJoiner(",", "{", "}");
            map.forEach((k, v) -> j.add(json(k.toString()) + ":" + json(v))); return j.toString();
        }
        if (value instanceof Iterable<?> values) {
            StringJoiner j = new StringJoiner(",", "[", "]"); for (Object v : values) j.add(json(v)); return j.toString();
        }
        throw new IllegalArgumentException("Unsupported JSON type");
    }
}
