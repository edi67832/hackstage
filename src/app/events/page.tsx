// Concerts for every signed-in account: buy tickets, back an opener, or sponsor an opening slot.
import { EventsCatalog } from "@/components/EventsCatalog";
import { Shell } from "@/components/Shell";

export default function EventsPage() {
  return (
    <Shell current="events" role="any">
      <EventsCatalog />
    </Shell>
  );
}
