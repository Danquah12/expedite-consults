import AdminDashboard from "@/components/AdminDashboard";
import Navbar from "@/components/Navbar";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const store = await readStore();

  return (
    <div className="min-h-screen bg-[#07070A]">
      <Navbar />
      <AdminDashboard
        initialConsultations={store.consultations}
        initialEnrollments={store.enrollments}
      />
    </div>
  );
}
