import type { ClientMessage, ServerMessage } from "@connect/shared";

export interface RoomLink {
  send(msg: ClientMessage): void;
  close(): void;
}

type Listener = (m: ServerMessage) => void;
type Status = (s: "connecting" | "open" | "lost") => void;

const PING = 20_000;
// Pong demora milissegundos; 10 s sem resposta é conexão morta. Medir pelo tempo (e não "o tique anterior
// ficou sem resposta") evita derrubar a call ao voltar pra aba: o timer atrasado dispara junto com o
// visibilitychange, antes de o pong chegar.
const PONG_WAIT = 10_000;

function socketLink(path: () => string, onMessage: Listener, onStatus: Status): RoomLink {
  let ws: WebSocket | null = null;
  let closed = false;
  let tries = 0;
  let ping: ReturnType<typeof setInterval> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  // Quando saiu o ping que ainda não teve resposta (0 = nenhum pendente).
  let sentAt = 0;
  const queue: ClientMessage[] = [];

  const connect = () => {
    clearTimeout(retry);
    retry = undefined;
    onStatus("connecting");
    const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${path()}`;
    const sock = new WebSocket(url);
    ws = sock;
    sock.onopen = () => {
      tries = 0;
      sentAt = 0;
      onStatus("open");
      queue.splice(0).forEach((m) => sock.send(JSON.stringify(m)));
      ping = setInterval(probe, PING);
    };
    sock.onmessage = (e) => {
      sentAt = 0;
      onMessage(JSON.parse(e.data as string) as ServerMessage);
    };
    sock.onclose = () => {
      if (ws === sock) lost();
    };
  };

  // Manda um ping se não há nenhum pendente; se há um pendente há tempo demais, a conexão morreu calada.
  const probe = () => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (sentAt) {
      if (Date.now() - sentAt > PONG_WAIT) drop();
      return;
    }
    sentAt = Date.now();
    ws.send(JSON.stringify({ t: "ping" }));
  };

  const lost = (delay = Math.min(8000, 500 * 2 ** tries++)) => {
    clearInterval(ping);
    ws = null;
    if (closed || retry) return;
    onStatus("lost");
    retry = setTimeout(connect, delay);
  };

  // Celular trocando de rede ou aba que dormiu: o socket fica pendurado sem nunca disparar onclose.
  const drop = () => {
    const sock = ws;
    if (!sock) return;
    sock.onclose = sock.onmessage = null;
    sock.close();
    lost(0);
  };

  // Voltou pra aba ou pra rede: não espera o backoff, reconecta já (ou testa se a conexão ainda vive).
  const wake = () => {
    if (closed || document.visibilityState === "hidden") return;
    if (!ws) {
      tries = 0;
      return connect();
    }
    probe();
  };
  const offline = () => drop();
  window.addEventListener("online", wake);
  window.addEventListener("offline", offline);
  document.addEventListener("visibilitychange", wake);

  connect();

  return {
    send: (m) => (ws?.readyState === 1 ? ws.send(JSON.stringify(m)) : queue.push(m)),
    close: () => {
      closed = true;
      clearInterval(ping);
      clearTimeout(retry);
      window.removeEventListener("online", wake);
      window.removeEventListener("offline", offline);
      document.removeEventListener("visibilitychange", wake);
      ws?.close();
    },
  };
}

export async function connectRoom(roomId: string, onMessage: Listener, onStatus: Status): Promise<RoomLink> {
  // Na reconexão pede o mesmo peer de volta: mão levantada, palco e gravação continuam com a pessoa.
  let self = "";
  return socketLink(
    () => `/api/rooms/${encodeURIComponent(roomId)}/ws${self ? `?peer=${encodeURIComponent(self)}` : ""}`,
    (m) => {
      if (m.t === "welcome") self = m.self;
      onMessage(m);
    },
    onStatus,
  );
}

/** Só assiste: não entra na call. Com sessão, dá pra falar no chat. */
export function watchRoom(roomId: string, onMessage: Listener, onStatus: Status): RoomLink {
  return socketLink(() => `/api/public/rooms/${encodeURIComponent(roomId)}/watch`, onMessage, onStatus);
}
