
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminLayout from "@/components/layout/AdminLayout";

interface ProtectedLayoutProps {
  children: React.ReactNode;
}

export default function ProtectedLayout({
  children,
}: ProtectedLayoutProps) {
  return (
    <AuthProvider>
      <ProtectedRoute>
        <AdminLayout>
          {children}
        </AdminLayout>
      </ProtectedRoute>
    </AuthProvider>
  );
}
