import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  notFound,
  Outlet,
  redirect,
  useRouterState,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { identifyUser } from "../lib/posthog";
import { keys, queryClient, sessionQuery, useMe } from "../lib/queries";
import { afterLogin, ARENA } from "../features/auth/next";
import { useCall } from "../features/room/active";
import { RouteError } from "./fallbacks";
import { NotFound } from "./NotFound";

const Call = lazy(() => import("../features/room/Call").then((m) => ({ default: m.Call })));
const Home = lazy(() => import("../features/home/Home").then((m) => ({ default: m.Home })));

function SignedIn({ children }: { children?: ReactNode }) {
  const { roomId } = useCall();
  const me = useMe();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (me) identifyUser(me.id, { email: me.email, name: me.name, handle: me.handle });
  }, [me?.id, me?.email, me?.name, me?.handle]);

  return (
    <>
      {children ?? <Outlet />}
      {roomId && (
        <Suspense fallback={null}>
          <Call key={roomId} roomId={roomId} mini={path !== `/sala/${roomId}`} />
        </Suspense>
      )}
    </>
  );
}

const session = async () => {
  try {
    return await queryClient.ensureQueryData(sessionQuery);
  } catch {
    // Falhou a rede, não a conta: segue como quem não entrou, mas marca pra conferir de novo na próxima tela.
    queryClient.setQueryData(keys.session, null);
    void queryClient.invalidateQueries({ queryKey: keys.session, refetchType: "none" });
    return null;
  }
};
const page = lazyRouteComponent;

const root = createRootRoute({
  notFoundComponent: NotFound,
  errorComponent: RouteError,
});

/** Tela de início: o coliseu e o botão que leva pra arena. */
const start = createRoute({
  getParentRoute: () => root,
  path: "/",
  component: page(() => import("../features/start/Start"), "Start"),
});

const login = createRoute({
  getParentRoute: () => root,
  path: "/entrar",
  validateSearch: (s: Record<string, unknown>): { de?: string; email?: string } => ({
    ...(typeof s.de === "string" && { de: s.de }),
    ...(typeof s.email === "string" && { email: s.email }),
  }),
  beforeLoad: async ({ search }) => {
    if ((await session())?.user.onboarded) throw redirect({ href: afterLogin(search.de) });
  },
  component: page(() => import("../features/auth/Login"), "Login"),
});

const LOST = "/signed-in/$";

/** Tudo depois da tela de início pede conta; quem ainda não disse o nome também passa pelo /entrar. */
const signedIn = createRoute({
  getParentRoute: () => root,
  id: "signed-in",
  beforeLoad: async ({ location, matches }) => {
    const s = await session();
    // Endereço que não existe mostra o 404 na hora, sem mandar ninguém entrar antes.
    if (!s?.user.onboarded && matches.at(-1)?.routeId === LOST) throw notFound();
    if (!s?.user.onboarded) throw redirect({ to: "/entrar", search: location.href === ARENA ? {} : { de: location.href } });
    return { user: s.user };
  },
  component: SignedIn,
});

const room = createRoute({
  getParentRoute: () => signedIn,
  path: "/sala/$roomId",
  component: page(() => import("../features/room/Room"), "Room"),
});

/** Uma tela só pra administrar tudo. O servidor confere o papel de novo em cada ação. */
const admin = createRoute({
  getParentRoute: () => signedIn,
  path: "/admin",
  validateSearch: (s: Record<string, unknown>): { aba?: "sala" | "eventos" | "videos" | "clima" | "pessoas" } =>
    s.aba === "sala" || s.aba === "eventos" || s.aba === "videos" || s.aba === "clima" || s.aba === "pessoas" ? { aba: s.aba } : {},
  beforeLoad: ({ context }) => {
    if (context.user.role !== "admin") throw redirect({ to: "/arena" });
  },
  component: page(() => import("../features/admin/Admin"), "Admin"),
});

/** Dentro do signedIn pra não derrubar a call de quem erra o endereço no meio dela. */
const lost = createRoute({ getParentRoute: () => signedIn, path: "$", component: NotFound });

/** A arena: os eventos, quem está ao vivo e o que vem por aí. */
const home = createRoute({
  getParentRoute: () => signedIn,
  path: "/arena",
  component: () => (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  ),
});

const recordings = createRoute({
  getParentRoute: () => signedIn,
  path: "/gravacoes",
  component: page(() => import("../features/recordings/Recordings"), "Recordings"),
});

const recording = createRoute({
  getParentRoute: () => signedIn,
  path: "/gravacoes/$id",
  component: page(() => import("../features/recordings/RecordingPage"), "RecordingPage"),
});

/** Endereços do biip antigo que muita gente salvou. */
const moved = ["/inicio", "/eventos"].map((path) =>
  createRoute({
    getParentRoute: () => root,
    path,
    beforeLoad: () => {
      throw redirect({ to: "/arena", replace: true });
    },
  }),
);

const tree = root.addChildren([start, login, ...moved, signedIn.addChildren([home, room, admin, recordings, recording, lost])]);

export const router = createRouter({
  routeTree: tree,
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
