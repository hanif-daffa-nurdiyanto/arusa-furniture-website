import { Suspense } from "react";
import { AdminLoginScreen } from "@/modules/admin";

const AdminLoginPage = () => <Suspense fallback={<p className="p-6">Loading admin…</p>}><AdminLoginScreen /></Suspense>;

export default AdminLoginPage;
