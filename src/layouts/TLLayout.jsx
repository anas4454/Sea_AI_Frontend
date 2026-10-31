import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import TLSidebar from '../navigation/TLSidebar';
import TLHeader from '../navigation/TLHeader';

export default function TLLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900 font-sans antialiased">
      <TLSidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
      <div className="flex-1 flex flex-col min-w-0">
        <TLHeader setIsMobileOpen={setIsMobileOpen} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}