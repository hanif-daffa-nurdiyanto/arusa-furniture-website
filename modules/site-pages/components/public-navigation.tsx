"use client";

import { usePathname } from "next/navigation";
import { PublicNavigationLinks } from "./public-navigation-links";

const PublicNavigation = () => <PublicNavigationLinks pathname={usePathname()} />;

export { PublicNavigation };
