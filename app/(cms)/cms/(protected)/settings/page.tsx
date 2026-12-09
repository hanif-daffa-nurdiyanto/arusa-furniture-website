import { Suspense } from "react";
import { requireAdminSession } from "@/modules/auth";
import { getSiteSettings } from "@/modules/settings/server/site-settings";
import { SettingsEditor } from "@/modules/settings/components/settings-editor";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const SettingsPage = async () => { await requireAdminSession(); return <SettingsEditor initialSettings={await getSiteSettings()} />; };
const Page = () => <Suspense fallback={<PageSkeleton />}><SettingsPage /></Suspense>;

export { Page as default };
