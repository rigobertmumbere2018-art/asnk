import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

let apiRequestTrackingInstalled = false;

function installApiRequestTracking() {
  if (typeof window === "undefined" || apiRequestTrackingInstalled) return;

  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    const parsedUrl = new URL(url, window.location.href);
    const shouldTrack = parsedUrl.origin === window.location.origin && parsedUrl.pathname.startsWith("/api/");

    if (!shouldTrack) return originalFetch(input, init);

    window.dispatchEvent(new Event("asnk:api-request-start"));
    return originalFetch(input, init).finally(() => {
      window.dispatchEvent(new Event("asnk:api-request-end"));
    });
  };

  apiRequestTrackingInstalled = true;
}

export const getRouter = () => {
  installApiRequestTracking();
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};

