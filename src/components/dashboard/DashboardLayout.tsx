import { ReactNode } from "react";
import Sidebar from "@/components/dashboard/Sidebar";

const DashboardLayout = ({ children }: { children: ReactNode }) => {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="lg:pl-64 pt-4 pb-12">
        <div className="container px-4 lg:px-8 max-w-7xl">{children}</div>
      </main>
    </div>
  );
};

export default DashboardLayout;
