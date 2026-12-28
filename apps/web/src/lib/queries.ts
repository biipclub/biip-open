import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import type { Period, Project, WallNote } from "@connect/shared";
import { api, type NewEvent } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: (n, e) => n < 2 && (e as { status?: number }).status !== 404 },
  },
});

export const keys = {
  session: ["session"] as const,
  rooms: ["rooms"] as const,
  room: (id: string) => ["room", id] as const,
  events: ["events"] as const,
  slots: (id: string) => ["slots", id] as const,
  projects: ["projects"] as const,
  project: (slug: string) => ["project", slug] as const,
  ranking: (p: Period) => ["ranking", p] as const,
  profile: (h: string) => ["profile", h] as const,
  recordings: ["recordings"] as const,
  recording: (id: string) => ["recording", id] as const,
  notices: ["notices"] as const,
  platform: ["platform"] as const,
  wall: ["wall"] as const,
  members: (q: string) => ["members", q] as const,
  preview: (url: string) => ["preview", url] as const,
  desks: ["desks"] as const,
  stash: ["stash"] as const,
  skill: (slug: string) => ["stash", slug] as const,
  publicProject: (slug: string) => ["public", "project", slug] as const,
  comments: (slug: string) => ["comments", slug] as const,
  lessons: ["lessons"] as const,
  lesson: (slug: string) => ["lesson", slug] as const,
  forum: (slug: string) => ["lesson", slug, "forum"] as const,
};

export const sessionQuery = {
  queryKey: keys.session,
  queryFn: () => api.session(),
  /** A navegação espera a sessão: tenta de novo rápido em vez de segurar a tela por segundos. */
  retryDelay: (n: number) => 150 * 2 ** n,
  staleTime: Infinity,
  refetchOnWindowFocus: "always" as const,
  refetchInterval: 60000,
};
export const roomsQuery = { queryKey: keys.rooms, queryFn: () => api.rooms(), refetchInterval: 20_000 };
export const platformQuery = { queryKey: keys.platform, queryFn: () => api.platform(), refetchInterval: 20_000 };
export const wallQuery = { queryKey: keys.wall, queryFn: () => api.wall(), refetchInterval: 60_000 };
export const eventsQuery = { queryKey: keys.events, queryFn: () => api.events() };
export const recordingsQuery = {
  queryKey: keys.recordings,
  queryFn: () => (queryClient.getQueryData(keys.session) ? api.recordings() : api.publicRecordings()),
};
export const recordingQuery = (id: string) => ({ queryKey: keys.recording(id), queryFn: () => api.recording(id) });
export const roomQuery = (id: string) => ({ queryKey: keys.room(id), queryFn: () => api.room(id) });
export const noticesQuery = { queryKey: keys.notices, queryFn: () => api.notices(), refetchInterval: 45_000 };
export const personCardQuery = (handle: string) => ({
  queryKey: ["person-card", handle] as const,
  queryFn: () => api.personCard(handle),
  staleTime: 5 * 60_000,
});

const useSession = () => useQuery(sessionQuery);
export const useMe = () => useSession().data?.user ?? null;
export const useFull = () => useMe()?.access === "full";

export function useOwns(ownerId: string | null | undefined) {
  const me = useMe();
  return !!me && (me.id === ownerId || me.role === "admin");
}

export function useStar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ project, on }: { project: Project; on: boolean }) => api.star(project.id, on),
    onMutate: ({ project, on }) => {
      const flip = (p: Project) => (p.id === project.id ? { ...p, starredByMe: on, stars: p.stars + (on ? 1 : -1) } : p);
      qc.setQueryData<Project[]>(keys.projects, (all) => all?.map(flip));
      qc.setQueryData<Project>(keys.project(project.slug), (p) => (p ? flip(p) : p));
    },
    onSettled: (_d, _e, { project }) => {
      qc.invalidateQueries({ queryKey: keys.projects });
      qc.invalidateQueries({ queryKey: keys.project(project.slug) });
      qc.invalidateQueries({ queryKey: ["ranking"] });
    },
  });
}

export function useRsvp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, going }: { id: string; going: boolean }) => api.rsvp(id, going),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.events }),
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewEvent) => api.createEvent(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.events }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<NewEvent> }) => api.updateEvent(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.events }),
  });
}

export function useDropEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.dropEvent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.events }),
  });
}

export function useRenameRecording() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => api.renameRecording(id, title),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: keys.recordings });
      qc.invalidateQueries({ queryKey: keys.recording(r.id) });
    },
  });
}

export function useDropRecording() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.dropRecording(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.recordings }),
  });
}

/** Muda a lista na mão: a do servidor pode vir alguns segundos atrasada. */
function useWallChange<In, Out>(mutationFn: (input: In) => Promise<Out>, change: (all: WallNote[], out: Out, input: In) => WallNote[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (out, input) => {
      await qc.cancelQueries({ queryKey: keys.wall });
      qc.setQueryData<WallNote[]>(keys.wall, (all = []) => change(all, out, input));
    },
  });
}

export const useAddNote = () => useWallChange(api.addNote, (all, note) => [note, ...all]);
export const useMoveNote = () =>
  useWallChange(
    ({ id, x, y }: Pick<WallNote, "id" | "x" | "y">) => api.moveNote(id, { x, y }),
    (all, note) => all.map((n) => (n.id === note.id ? note : n)),
  );
export const useDropNote = () => useWallChange(api.dropNote, (all, _, id) => all.filter((n) => n.id !== id));

export function useReadNotices() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => api.readNotices(ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.notices }),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useCallback(async () => {
    await api.logout();
    const { resetPosthog } = await import("./posthog");
    resetPosthog();
    qc.setQueryData(keys.session, null);
    navigate({ to: "/" });
  }, [qc, navigate]);
}
