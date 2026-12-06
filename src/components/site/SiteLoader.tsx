import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import logoAsset from "@/assets/asnk-logo.jpg.asset.json";

const SHOW_DELAY_MS = 180;

export function SiteLoader() {
  const isLoading = useRouterState({ select: (state) => state.isLoading });
  const [visible, setVisible] = useState(false);
  const [apiRequests, setApiRequests] = useState(0);

  useEffect(() => {
    const handleStart = () => setApiRequests((count) => count + 1);
    const handleEnd = () => setApiRequests((count) => Math.max(0, count - 1));

    window.addEventListener("asnk:api-request-start", handleStart);
    window.addEventListener("asnk:api-request-end", handleEnd);
    return () => {
      window.removeEventListener("asnk:api-request-start", handleStart);
      window.removeEventListener("asnk:api-request-end", handleEnd);
    };
  }, []);

  const isPending = isLoading || apiRequests > 0;

  useEffect(() => {
    if (!isPending) {
      setVisible(false);
      return;
    }

    const timeout = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [isPending]);

  if (!visible) return null;

  return (
    <div className="site-loader" aria-hidden="true">
      <div className="site-loader__mark">
        <span className="site-loader__orbit" />
        <img src={logoAsset.url} alt="" width="88" height="88" />
      </div>
    </div>
  );
}

