package floydCycleDetection;

import java.util.HashSet;
import java.util.Set;

public class FloydLinkedList {

    public static final class Node {
        final String name;
        Node next;

        // equals/hashCode er ikke overskrevet: to noder er kun ens, hvis de er det samme objekt
        public Node(String name){
            this.name = name;
        }
    }

    private FloydLinkedList(){}

    private static String nameOf(Node node){
        return node == null ? "null" : node.name;
    }

    public static boolean hasCycleWithHashSet(Node head){
        Set<Node> visited = new HashSet<>();
        Node current = head;
        while(current != null){
            if(!visited.add(current)){
                return true;
            }
            current = current.next;
        }
        return false;
    }

    // find mødestedet eller null hvis der ikke er en ring
    static Node findMeetingPoint(Node head, boolean trace){
        Node tortoise = head;
        Node hare = head;

        if(trace){
            System.out.printf("%-12s%-10s%-10s%n", "Iteration", "Langsom", "Hurtig");
            System.out.printf("%-12s%-10s%-10s%n", "Start", nameOf(tortoise), nameOf(hare));
        }

        int iteration = 0;
        while(hare != null && hare.next != null){
            tortoise = tortoise.next;
            hare = hare.next.next;
            iteration++;
            if(trace){
               System.out.printf("%-12d%-10s%-10s%n", iteration, nameOf(tortoise), nameOf(hare));
            }
            if (tortoise == hare){
                return tortoise;
            }
        }
        return null;
    }

    public static boolean hasCycle(Node head){
        return findMeetingPoint(head, false) != null;
    }

    //ringens første rum
    static Node findCycleStart(Node head, Node meeting, boolean trace){
        Node fromHead = head;
        Node fromMeeting = meeting;

        if(trace){
            System.out.printf("%n%-12s%-10s%-10s%n", "Trin", "Fra A", "Fra mødested");
            System.out.printf("%-12s%-10s%-10s%n", "Start", nameOf(fromHead), nameOf(fromMeeting));
        }
        int step = 0;
        while(fromHead != fromMeeting){
            fromHead = fromHead.next;
            fromMeeting = fromMeeting.next;
            step++;
            if(trace){
                System.out.printf("%-12d%-10s%-10s%n", step, nameOf(fromHead), nameOf(fromMeeting));
            }
        }
        return fromHead;
    }

    // trin fra head til ringens start
    static int tailLength(Node head, Node cycleStart){
        int count = 0;
        for (Node current = head; current != cycleStart; current = current.next){
            count++;
        }
        return count;
    }

    // gå en gang rundt fra mødestedet
    static int cycleLength(Node meeting){
        int length = 1;
        for(Node current = meeting.next; current != meeting; current = current.next){
            length++;
        }
        return length;
    }

    // bygger rum 0. cycleStart = -1 giiver en rute uden ring.
    public static Node buildList(int size, int cycleStart){
        if(size == 0){
            return null;
        }
        Node[] nodes = new Node[size];
        for(int i = 0; i < size; i++){
            nodes[i] = new Node("Rum " + i);
        }
        for(int i = 0; i < size - 1; i++){
            nodes[i].next = nodes[i + 1];
        }
        if(cycleStart >= 0){
            nodes[size - 1].next = nodes[cycleStart];
        }
        return nodes[0];
    }
}