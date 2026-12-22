import { useQuery } from "@tanstack/react-query";
import { eventsQuery, roomsQuery } from "../../lib/queries";
import { endOf } from "../home/when";
import { Lobby } from "../room/Lobby";

/** A página inicial é a call: a sala com gente ou a do próximo evento. */
export function Start() {
  const rooms = useQuery(roomsQuery);
  const events = useQuery(eventsQuery);
  const next = (events.data ?? []).filter((e) => endOf(e) > Date.now()).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  const loading = rooms.isPending || events.isPending;
  const roomId = rooms.data?.find((r) => r.live)?.id ?? next?.roomId;
  return <Lobby roomId={loading ? undefined : roomId} loading={loading} />;
}
