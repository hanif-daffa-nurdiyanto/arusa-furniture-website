"use client";

import Link from "next/link";
import { Children, type ComponentProps } from "react";
import { useSiteSettings } from "./site-settings-provider";
import { translate } from "./translate";

const SiteLink = (props: ComponentProps<typeof Link>) => {
  const { settings } = useSiteSettings();
  return <Link {...props} title={translate(props.title, settings.language)} aria-label={translate(props["aria-label"], settings.language)}>
    {Children.map(props.children, (child) => typeof child === "string" ? translate(child, settings.language) : child)}
  </Link>;
};

export { SiteLink };
