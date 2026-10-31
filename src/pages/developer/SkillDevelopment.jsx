import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function SkillDevelopment() {
  const navigate = useNavigate();

  const skills = [
    { name: 'API design', score: 84, level: 'Advanced' },
    { name: 'Input validation', score: 88, level: 'Advanced' },
    { name: 'Unit testing', score: 72, level: 'Proficient' },
    { name: 'Boundary testing', score: 58, level: 'Developing' },
    { name: 'Query optimization', score: 63, level: 'Developing' },
    { name: 'Async error handling', score: 76, level: 'Proficient' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Build skills that stay with you</h1>
        <p className="mt-1 text-xs text-slate-500">
          A personalized growth path informed by your completed sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-12">
        {/* Skill Progress Bars */}
        <div className="min-w-0 space-y-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6 lg:col-span-7">
          <h3 className="text-base font-bold text-slate-900">Your skill profile</h3>
          <div className="space-y-5">
            {skills.map((s) => (
              <div key={s.name} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-800">{s.name}</span>
                  <span className="text-blue-600">{s.score} / 100</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${s.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Practice Task */}
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6 lg:col-span-5">
          <span className="px-3 py-1 bg-amber-50 text-amber-700 text-xs font-semibold rounded-full">
            Priority practice
          </span>
          <h3 className="text-xl font-bold text-slate-900">Write boundary-value tests</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Strengthen your handling of empty inputs, limits, and out-of-range values with a focused discount-calculator task.
          </p>
          <button
            onClick={() => navigate('/tasks/TASK-112')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-semibold text-white shadow-md transition-all hover:bg-blue-700"
          >
            <span>View task</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}