"use client";

import { useEffect, useState } from "react";

type AppIntroSplashProps = {
  title: string;
  subtitle: string;
};

export function AppIntroSplash({ title, subtitle }: AppIntroSplashProps) {
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem("did_intro_seen") !== "1";
  });

  useEffect(() => {
    if (!visible) {
      return;
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem("did_intro_seen", "1");
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="intro-splash" role="status" aria-live="polite">
      <div className="intro-inner">
        <p className="intro-kicker">Launching</p>
        <h1 className="intro-title">{title}</h1>
        <p className="intro-subtitle">{subtitle}</p>
      </div>
    </div>
  );
}
