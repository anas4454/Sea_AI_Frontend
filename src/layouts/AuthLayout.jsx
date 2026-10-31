import { Cpu, Sparkles } from 'lucide-react';

export const AuthLayout = ({ children, title, subtitle }) => {
  return (
    <div className="min-h-screen w-full flex bg-[#0B0F19] lg:bg-white text-slate-100 dark:text-slate-100 font-sans antialiased overflow-x-hidden">
      
      {/* LEFT SIDE: Laptop/Desktop Brand Showcase (Hidden on Mobile/Tablet) */}
      <div className="hidden lg:flex lg:w-[48%] xl:w-[45%] bg-[#0B0F19] p-8 xl:p-14 flex-col justify-between relative overflow-hidden border-r border-slate-800/60">
        {/* Glow Accents */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="flex items-center gap-3 z-10">
          <div className="w-10 h-10 bg-linear-to-tr from-blue-600 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Cpu className="text-white w-5 h-5" />
          </div>
          <span className="text-2xl font-extrabold text-white tracking-tight">SEA.AI</span>
        </div>

        {/* Dynamic Content / Left Card */}
        <div className="my-auto z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold tracking-wider uppercase mb-6">
            <Sparkles size={14} />
            <span>AI-ASSISTED DEVELOPMENT</span>
          </div>

          <h1 className="text-4xl xl:text-5xl font-bold text-white tracking-tight leading-tight mb-4">
            Build with AI.<br />Grow with insight.
          </h1>
          <p className="text-slate-400 text-base leading-relaxed mb-8">
            A clearer picture of your productivity, code quality, and the balance between your skills and AI assistance.
          </p>

          {/* Efficiency Analytics Card */}
          <div className="bg-[#121827]/80 backdrop-blur-md border border-slate-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">YOUR DEVELOPMENT, IN FOCUS</span>
              <Sparkles className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-5xl font-bold text-white tracking-tight">86</span>
              <span className="text-sm font-medium text-slate-400">/ 100 efficiency</span>
            </div>
            
            {/* SVG Graph */}
            <div className="h-28 w-full">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 300 80">
                <line x1="0" y1="20" x2="300" y2="20" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="0" y1="50" x2="300" y2="50" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 4" />
                <path
                  d="M 0 70 Q 30 65 60 60 T 120 45 T 180 30 T 240 35 T 300 15"
                  fill="none"
                  stroke="url(#gradient)"
                  strokeWidth="3"
                />
                <defs>
                  <linearGradient id="gradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <p className="text-xs text-slate-500 mt-2">Not just faster code. More confident development.</p>
          </div>
        </div>

        <div className="text-xs text-slate-500 z-10">
          AI-Assisted Software Development Efficiency Analyzer
        </div>
      </div>

      {/* RIGHT SIDE: Auth Form Container (Responsive for all screens) */}
      <div className="w-full lg:w-[52%] xl:w-[55%] flex flex-col justify-between p-6 sm:p-12 lg:p-16 xl:p-20 bg-[#0B0F19] lg:bg-white text-slate-100 lg:text-slate-900 min-h-screen">
        
        {/* Mobile Header Logo */}
        <div className="flex lg:hidden items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-linear-to-tr from-blue-600 to-indigo-500 rounded-xl flex items-center justify-center">
              <Cpu className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-white">SEA.AI</span>
          </div>
        </div>

        <div className="max-w-md w-full mx-auto my-auto space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white lg:text-slate-900">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-slate-400 lg:text-slate-600">
                {subtitle}
              </p>
            )}
          </div>

          {/* Page Form Slot */}
          {children}
        </div>

        {/* Footer info */}
        <div className="mt-8 text-center text-xs text-slate-500">
          Your code and session data stay in your workspace.
        </div>
      </div>
    </div>
  );
};