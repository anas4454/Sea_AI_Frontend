import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../navigation/Sidebar';
import Header from '../navigation/Header';

export default function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-slate-100 font-sans text-slate-900 antialiased lg:h-screen lg:min-h-0 lg:overflow-hidden">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-64 lg:h-screen lg:min-h-0">
        <Header onMenuClick={() => setIsSidebarOpen(true)} />
        <main className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-5 lg:min-h-0 lg:overflow-y-auto lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}