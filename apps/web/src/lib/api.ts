import type {
  Member,
  Platform,
  Role,
  WeatherId,
  Outfit,
  Donation,
  DonationCheckout,
  DonationKind,
  ConnectEvent,
  EventKind,
  LinkPreview,
  Notice,
  PersonCard,
  Project,
  PublicUser,
  Recap,
  Recording,
  RoomSummary,
  Session,
  TranscriptLine,
  User,
  WallNote,
} from "@connect/shared";

export interface NewEvent {
  kind: EventKind;
  title: string;
  description: string;
  startsAt: string;
  duration: number;
  weekly: boolean;
}

interface RecordingDetail {
  recording: Recording;
  transcript: TranscriptLine[];
  recap: Recap | null;
}

interface NewRecording {
  roomId: string;
  eventId: string | null;
  title: string;
  kind: EventKind;
  startedAt: string;
  people: PublicUser[];
}

interface FinishedRecording {
  uploadId: string;
  duration: number;
  chapters: Recording["chapters"];
  people: PublicUser[];
  transcript: TranscriptLine[];
}

export interface BanEntry {
  user: PublicUser;
  by: PublicUser | null;
  at: number;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: "include",
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(res.status, body?.error ?? res.statusText);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const get = <T>(path: string) => call<T>(path);
const post = <T>(path: string, body?: unknown) =>
  call<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
const patch = <T>(path: string, body: unknown) => call<T>(path, { method: "PATCH", body: JSON.stringify(body) });
const remove = (path: string) => call<void>(path, { method: "DELETE" });
const at = (base: string, id: string) => `${base}/${encodeURIComponent(id)}`;

export const api = {
  donateRoom: (roomId: string) => get<{ id: string; title: string }>(`/public/donate/room/${encodeURIComponent(roomId)}`),
  donate: (input: {
    room: string;
    kind: DonationKind;
    amount: number;
    name: string;
    email: string;
    whatsapp: string;
    taxId: string;
    message: string;
    site: string;
    minutes?: number;
  }) => post<DonationCheckout>("/public/donate/checkout", input),
  donateStatus: (id: string) => get<DonationCheckout>(`/public/donate/checkout/${encodeURIComponent(id)}`),
  donateBanner: (id: string, token: string, banner: string) =>
    post<void>(`/public/donate/checkout/${encodeURIComponent(id)}/banner`, { token, banner }),
  roomDonations: (roomId: string) => get<Donation[]>(`/rooms/${encodeURIComponent(roomId)}/donations`),
  showDonation: (roomId: string, id: string) => post<void>(`/rooms/${encodeURIComponent(roomId)}/donations/${encodeURIComponent(id)}/show`),
  uploadMusic: (roomId: string, file: File) =>
    call<{ url: string }>(`/rooms/${encodeURIComponent(roomId)}/music`, {
      method: "POST",
      body: file,
      headers: { "content-type": file.type || "audio/mpeg" },
    }),
  markDonation: (roomId: string, id: string, done: boolean) =>
    post<void>(`/rooms/${encodeURIComponent(roomId)}/donations/${encodeURIComponent(id)}/done`, { done }),
  session: () => get<Session | null>("/auth/session"),
  sendCode: (email: string) => post<void>("/auth/email", { email }),
  enterWithCode: (email: string, code: string) => post<{ user: User }>("/auth/email/code", { email, code }),
  saveName: (name: string) => post<User>("/auth/name", { name }),
  saveProfile: (body: Pick<User, "name" | "clay"> & { outfit: Outfit | null }) => patch<User>("/me", body),
  logout: () => post<void>("/auth/logout"),

  /** Públicas: a sala principal vem sempre, mesmo vazia; as outras só se estiverem ao vivo. */
  rooms: () => get<RoomSummary[]>("/public/rooms"),
  room: (id: string) => get<RoomSummary>(at("/public/rooms", id)),

  platform: () => get<Platform>("/public/platform"),
  setWeather: (weather: WeatherId | null) => call<Platform>("/admin/weather", { method: "PUT", body: JSON.stringify({ weather }) }),
  endEvent: () => call<Platform>("/admin/stage", { method: "DELETE" }),
  members: (q: string) => get<{ total: number; people: Member[] }>(`/admin/people?q=${encodeURIComponent(q)}`),
  setMember: (id: string, body: { role?: Role; banned?: boolean }) => patch<void>(at("/admin/people", id), body),

  events: () => get<ConnectEvent[]>("/public/events"),
  rsvp: (id: string, going: boolean) => post<ConnectEvent>(`${at("/events", id)}/rsvp`, { going }),
  createEvent: (input: NewEvent) => post<ConnectEvent>("/events", input),
  updateEvent: (id: string, input: Partial<NewEvent>) => patch<ConnectEvent>(at("/events", id), input),
  dropEvent: (id: string) => remove(at("/events", id)),
  star: (id: string, on: boolean) => post<Project>(`${at("/projects", id)}/star`, { on }),
  preview: (url: string) => get<LinkPreview>(`/preview?url=${encodeURIComponent(url)}`),
  personCard: (handle: string) => get<PersonCard>(`${at("/public/people", handle)}/card`),

  recordings: () => get<Recording[]>("/recordings"),
  publicRecordings: () => get<Recording[]>("/public/recordings"),
  recording: (id: string) => get<RecordingDetail>(at("/recordings", id)),
  openRecording: (input: NewRecording) => post<{ id: string; uploadId: string }>("/recordings", input),
  putPart: async (id: string, uploadId: string, n: number, part: Blob, at: number) => {
    const res = await fetch(`/api/recordings/${id}/parts/${n}?upload=${encodeURIComponent(uploadId)}&at=${at}`, {
      method: "PUT",
      credentials: "include",
      body: part,
    });
    if (!res.ok) throw new ApiError(res.status, "upload");
  },
  finishRecording: (id: string, input: FinishedRecording) => post<Recording>(`/recordings/${id}/complete`, input),
  renameRecording: (id: string, title: string) => patch<Recording>(at("/recordings", id), { title }),
  dropRecording: (id: string) => remove(at("/recordings", id)),

  wall: () => get<WallNote[]>("/public/wall"),
  addNote: (body: Pick<WallNote, "text" | "color" | "x" | "y">) => post<WallNote>("/wall", body),
  moveNote: (id: string, to: Pick<WallNote, "x" | "y">) => patch<WallNote>(at("/wall", id), to),
  dropNote: (id: string) => remove(at("/wall", id)),

  notices: () => get<Notice[]>("/notices"),
  readNotices: (ids: string[]) => post<void>("/notices/read", { ids }),

  modBans: () => get<BanEntry[]>("/moderation/bans"),
  unban: (userId: string) => remove(`/moderation/bans/${encodeURIComponent(userId)}`),
};
