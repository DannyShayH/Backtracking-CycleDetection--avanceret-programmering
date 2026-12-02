package floydCycleDetection;

public class Main {
    static void main() {

        FloydLinkedList.Node a = new FloydLinkedList.Node("A"), b = new FloydLinkedList.Node("B"), c = new FloydLinkedList.Node("C");
        FloydLinkedList.Node d = new FloydLinkedList.Node("D"), e = new FloydLinkedList.Node("E"), f = new FloydLinkedList.Node("F");
        a.next = b;
        b.next = c;
        c.next = d;
        d.next = e;
        e.next = c;

        analyze("Opgave 1+2: E peger på C", a);

        e.next = f;
        analyze("Opgave 3: E peger på F", a);

        //specialtilfælde
        analyze("Tom rute (head er null)", null);

        FloydLinkedList.Node pointedAtSelf = new FloydLinkedList.Node("A");
        pointedAtSelf.next = pointedAtSelf;
        analyze("Et rum der peger på sig selv", pointedAtSelf);

        FloydLinkedList.Node a1 = new FloydLinkedList.Node("A"), b1 = new FloydLinkedList.Node("B"), a2 = new FloydLinkedList.Node("A");
        a1.next = b1;
        b1.next = a2;
        analyze("To rum med samme navn", a1);

        analyze("Ingen ring, lige antal (4)", FloydLinkedList.buildList(4,-1));
        analyze("Ingen ring, ulige antal (3)", FloydLinkedList.buildList(3,-1));

        bigRoom();

    }
    static void analyze(String title, FloydLinkedList.Node head){
        System.out.println("\n=== " + title + " ===");

        FloydLinkedList.Node meeting = FloydLinkedList.findMeetingPoint(head, true);
        if(meeting == null){
            System.out.println("Ingen ring");
            return;
        }
        System.out.println("Mødested: " + meeting.name);

        FloydLinkedList.Node start = FloydLinkedList.findCycleStart(head, meeting, true);
        System.out.println("Ringens første rum: " + start.name);
        System.out.println("Ringens længde: " + FloydLinkedList.cycleLength(meeting));
        System.out.println("Halens længde: " + FloydLinkedList.tailLength(head, start));
    }

    static void bigRoom(){
        FloydLinkedList.Node head = FloydLinkedList.buildList(1000000, 400000);
        System.out.println("\n=== Opgave 4: Floyd vs logbog ===");

        for(int run = 1; run <= 5; run++){
            long start = System.nanoTime();
            boolean floyd = FloydLinkedList.hasCycle(head);
            long floydMs = (System.nanoTime() - start) / 1000000;

            start = System.nanoTime();
            boolean set = FloydLinkedList.hasCycleWithHashSet(head);
            long setMs = (System.nanoTime() - start) / 1000000;

            System.out.println("Kørsel " + run + ": Floyd " + floydMs + "ms (" + floyd + "), HashSet " + setMs + "ms (" + set + ")");
        }
    }
}
