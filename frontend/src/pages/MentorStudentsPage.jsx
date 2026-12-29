import React, { useEffect, useState } from 'react';
import { Users, ShieldCheck } from 'lucide-react';
import api, { getApiError } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function MentorStudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/mentor/students')
      .then((res) => setStudents(res.data.items || []))
      .catch((err) => console.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullHeight label="Loading students progress..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">Student Progress Directory</h1>
        <p className="mt-1 text-sm text-theme-body">
          Track demonstrated vs. mentor-verified skills across registered learners.
        </p>
      </div>

      {students.length === 0 ? (
        <EmptyState icon={Users} title="No students found" description="Students will appear once they register." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {students.map((st) => (
            <div key={st.id} className="glass-card p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-theme-ink">{st.full_name}</h2>
                    {st.is_demo && (
                      <span className="tone-amber rounded px-1.5 py-0.5 text-[10px] font-semibold">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-theme-body">{st.email}</p>
                  {st.institution && <p className="mt-1 text-xs text-theme-muted">{st.institution}</p>}
                </div>
                <div className="text-right">
                  <p className="font-mono text-2xl font-bold text-theme-cyan">{st.average_score}</p>
                  <p className="text-[10px] uppercase tracking-wider text-theme-muted">Avg Score</p>
                </div>
              </div>

              <div className="surface-inset mt-4 grid grid-cols-3 gap-2 p-3 text-center text-xs">
                <div>
                  <p className="font-mono text-base font-bold text-theme-ink">{st.submissions_count}</p>
                  <p className="text-theme-muted">Submissions</p>
                </div>
                <div>
                  <p className="font-mono text-base font-bold text-theme-emerald">
                    {st.verified_skills_count}
                  </p>
                  <p className="text-theme-muted">Verified</p>
                </div>
                <div>
                  <p className="font-mono text-base font-bold text-theme-cyan">
                    {st.demonstrated_skills_count}
                  </p>
                  <p className="text-theme-muted">Demonstrated</p>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-theme-body">
                  <ShieldCheck className="h-3.5 w-3.5 text-theme-emerald" /> Recorded Competencies
                </p>
                {st.skills.length === 0 ? (
                  <p className="text-xs text-theme-muted">No evaluated skills yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {st.skills.map((sk) => (
                      <span
                        key={sk.skill_name}
                        className="tone-neutral inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]"
                      >
                        <span className="font-medium text-theme-ink">
                          {sk.skill_name} ({sk.score})
                        </span>
                        <StatusBadge label={sk.status} showIcon={false} className="px-1.5 py-0 text-[10px]" />
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
