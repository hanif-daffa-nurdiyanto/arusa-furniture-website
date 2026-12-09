import { Suspense } from "react";
import { requireAdminSession } from "@/modules/auth";
import { UserManager } from "@/modules/users/components/user-manager";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const UsersPage = async () => { await requireAdminSession(); return <UserManager />; };
const Page = () => <Suspense fallback={<PageSkeleton />}><UsersPage /></Suspense>;

export { Page as default };
