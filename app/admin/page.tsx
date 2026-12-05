import { Suspense } from "react";
import { AdminDashboardScreen } from "@/modules/admin";

const AdminPage = () => <Suspense fallback={<p className="p-6">Loading admin…</p>}><AdminDashboardScreen /></Suspense>;

export default AdminPage;
