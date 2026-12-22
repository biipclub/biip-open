import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useEffect } from "react";
import { roomQuery, useMe } from "../../lib/queries";
import { useTitle } from "../../lib/useTitle";
import { forgetCall, useCall } from "./active";
import { Ended } from "./Ended";
import { Lobby } from "./Lobby";

export function Room() {
  const { roomId } = useParams({ from: "/signed-in/sala/$roomId" });
  const me = useMe();
  const { data: room } = useQuery(roomQuery(roomId));
  const call = useCall();
  useTitle(room?.title ?? "Sala");

  useEffect(() => forgetCall, [roomId]);

  if (!me || call.roomId === roomId) return null;
  if (call.left?.roomId === roomId)
    return <Ended room={room} seconds={call.left.seconds} recording={call.left.recording} onBack={forgetCall} />;
  return <Lobby roomId={roomId} />;
}
