import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import logoAsset from "@/assets/asnk-logo.jpg.asset.json";

const SHOW_DELAY_MS = 180;

export function SiteLoader() {
  const isLoading = useRouterState({ select: (state) => state.isLoading });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setVisible(false);
      return;
    }

    const timeout = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [isLoading]);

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

