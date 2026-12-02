import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PortalSectionId, WeeklyTaskItem } from '../../types/portal';
import { StatusText, StatusTone } from '../common/StatusText';

interface UpcomingTasksCardProps {
  tasks: WeeklyTaskItem[];
  onNavigate: (section: PortalSectionId) => void;
}

const STATUS_TONE: Record<WeeklyTaskItem['status'], StatusTone> = {
  'In Progress': 'info',
  'In Review': 'warning',
  Completed: 'success',
  Scheduled: 'neutral',
};

export const UpcomingTasksCard: React.FC<UpcomingTasksCardProps> = ({ tasks, onNavigate }) => {
  const activeTasks = tasks.filter((t) => t.status !== 'Completed').slice(0, 4);

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-[#0B1530]">Upcoming Tasks</h3>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            Week 6 active sprint priorities
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('weekly-tasks')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1d4ed8] cursor-pointer whitespace-nowrap"
        >
          <span>All tasks</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="divide-y divide-slate-100 flex-1">
        {activeTasks.map((task) => (
          <div key={task.id} className="py-3.5 first:pt-4 last:pb-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate('weekly-tasks')}
                  className="text-sm font-medium text-[#0B1530] hover:text-[#2563EB] transition-colors text-left cursor-pointer"
                >
                  {task.title}
                </button>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] tabular-nums">
                  <span>{task.track}</span>
                  <span aria-hidden="true">·</span>
                  <span>Due {task.dueDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{task.priority} Priority</span>
                </div>
              </div>
              <StatusText label={task.status} tone={STATUS_TONE[task.status]} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
