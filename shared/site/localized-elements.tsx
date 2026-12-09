"use client";

import { Children, type ComponentProps, type ReactNode } from "react";
import { useSiteSettings } from "./site-settings-provider";
import { translate } from "./translate";

const useLocalize = () => {
  const { settings } = useSiteSettings();
  const text = (value: string | undefined) => translate(value, settings.language);
  const children = (value: ReactNode) => Children.map(value, (child) => typeof child === "string" ? text(child) : child);
  const attributes = <T extends { title?: string; "aria-label"?: string }>(props: T) => ({ ...props, title: text(props.title), "aria-label": text(props["aria-label"]) });
  return { text, children, attributes };
};
const SiteButton = (props: ComponentProps<"button">) => {
  const t = useLocalize();
  return <button {...t.attributes(props)}>{t.children(props.children)}</button>;
};
const SiteInput = (props: ComponentProps<"input">) => {
  const t = useLocalize();
  return <input {...t.attributes(props)} placeholder={t.text(props.placeholder)} />;
};
const SiteSelect = (props: ComponentProps<"select">) => {
  const t = useLocalize();
  return <select {...t.attributes(props)} />;
};
const SiteTextarea = (props: ComponentProps<"textarea">) => {
  const t = useLocalize();
  return <textarea {...t.attributes(props)} placeholder={t.text(props.placeholder)} />;
};
const SiteNav = (props: ComponentProps<"nav">) => {
  const t = useLocalize();
  return <nav {...t.attributes(props)} />;
};
const SiteFrame = (props: ComponentProps<"iframe">) => {
  const t = useLocalize();
  return <iframe {...t.attributes(props)} />;
};
const SiteSpan = (props: ComponentProps<"span">) => {
  const t = useLocalize();
  return <span {...t.attributes(props)} />;
};
const SiteSection = (props: ComponentProps<"section">) => {
  const t = useLocalize();
  return <section {...t.attributes(props)} />;
};
const SiteDiv = (props: ComponentProps<"div">) => {
  const t = useLocalize();
  return <div {...t.attributes(props)} />;
};
const SiteOutput = (props: ComponentProps<"output">) => {
  const t = useLocalize();
  return <output {...t.attributes(props)} />;
};

export { SiteButton, SiteInput, SiteSelect, SiteTextarea, SiteNav, SiteFrame, SiteSpan, SiteSection, SiteDiv, SiteOutput };
