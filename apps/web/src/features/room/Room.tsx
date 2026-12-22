import { useQuery } from "@tanstack/react-query";
import { Navigate, useParams } from "@tanstack/react-router";
import { useEffect } from "react";
import { unlockAudio } from "../../lib/audio";
import { platformQuery, roomQuery, useMe } from "../../lib/queries";
import { forgetCall, joinCall, useCall } from "./active";
import { Ended } from "./Ended";
import { PreJoin } from "./PreJoin";

export function Room() {
  const { roomId } = useParams({ from: "/signed-in/sala/$roomId" });
  const me = useMe();
  const { data: room } = useQuery(roomQuery(roomId));
  const platform = useQuery(platformQuery).data;
  const call = useCall();

  useEffect(() => forgetCall, [roomId]);

  if (!me || call.roomId === roomId) return null;
  if (call.left?.roomId === roomId)
    return <Ended room={room} seconds={call.left.seconds} recording={call.left.recording} onBack={forgetCall} />;
  // Link aberto antes da hora: quem não organiza espera na arena.
  if (me.role === "member" && room?.eventId && platform && platform.open?.roomId !== roomId) return <Navigate to="/arena" replace />;
  return <PreJoin room={room} me={me} onJoin={() => (unlockAudio(), joinCall(roomId))} />;
}
