"use client";

import { createContext, useContext, useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { LazyMotion, MotionConfig, domAnimation, m, useAnimate, useInView } from "framer-motion";

const MotionEnabledContext = createContext(false);
const subscribeMotionPreference = (listener: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const getMotionPreference = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerMotionPreference = () => false;
const LandingMotion = ({ children }: { children: ReactNode }) => {
  const enabled = useSyncExternalStore(subscribeMotionPreference, getMotionPreference, getServerMotionPreference);
  return <MotionEnabledContext.Provider value={enabled}><MotionConfig reducedMotion={enabled ? "never" : "always"}><LazyMotion features={domAnimation} strict>{children}</LazyMotion></MotionConfig></MotionEnabledContext.Provider>;
};
const MotionReveal = ({ children, className, style, delay = 0, distance = 20 }: { children: ReactNode; className?: string; style?: CSSProperties; delay?: number; distance?: number }) => {
  const enabled = useContext(MotionEnabledContext);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const entered = useInView(scope, { once: true, amount: "some", margin: "0px 0px -40px 0px" });
  const played = useRef(false);
  const controls = useRef<{ complete: () => void } | null>(null);
  useEffect(() => {
    if (!enabled) { controls.current?.complete(); return; }
    if (!entered || played.current || !scope.current) return;
    played.current = true;
    if (scope.current.matches(":focus-within")) return;
    // SSR stays fully visible. Start the reveal only after entering the viewport.
    controls.current = animate(scope.current, { opacity: [0.25, 1], transform: [`translateY(${distance}px)`, "none"] }, { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] });
  }, [animate, delay, distance, enabled, entered, scope]);
  return <div ref={scope} className={className} style={style} onFocusCapture={() => { played.current = true; controls.current?.complete(); }}>{children}</div>;
};
const MotionCard = ({ children, className = "" }: { children: ReactNode; className?: string }) => {
  const enabled = useContext(MotionEnabledContext);
  return <m.div className={`min-w-0 ${className}`} initial={false} whileHover={enabled ? { y: -4, scale: 1.01 } : undefined} transition={{ duration: 0.25, ease: "easeOut" }}>{children}</m.div>;
};
export { LandingMotion, MotionReveal, MotionCard };
