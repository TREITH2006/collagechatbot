import AdminDashboard from "@/components/admin/AdminDashboard";

export default function AdminPage() {
  const collegeName =
    process.env.NEXT_PUBLIC_COLLEGE_NAME || "College Assistant";
  return <AdminDashboard collegeName={collegeName} />;
}
