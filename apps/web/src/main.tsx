import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IconContext } from "@phosphor-icons/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles/app.css";
import { queryClient } from "./lib/queries";
import { router } from "./app/router";
import { initPosthog } from "./lib/posthog";
import { watchTheme } from "./lib/theme";
import { watchStaleChunks } from "./lib/stale";

watchTheme();
watchStaleChunks();
initPosthog();

const icons = { weight: "duotone" as const };

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <IconContext.Provider value={icons}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </IconContext.Provider>
  </StrictMode>,
);
