import React from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { PortalSectionId, WeeklyTaskItem } from '../../types/portal';
import { StatusText, StatusTone } from '../common/StatusText';
import { EmptyState } from '../common/SurfaceCard';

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
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const activeWeek = activeTasks[0]?.weekNumber ?? tasks[0]?.weekNumber ?? 6;

  return (
    <section aria-label="Upcoming weekly tasks" className="flex flex-col">
      {/* Unboxed Editorial Section Header */}
      <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#DEDED8]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
              Week {activeWeek} Deliverables
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-[#68738A]">
              ({activeTasks.length} open)
            </span>
          </div>
          <p className="font-support mt-0.5 text-xs text-[#68738A]">
            Active sprint priorities requiring sign-off
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('weekly-tasks')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>All tasks</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {activeTasks.length > 0 ? (
        <div className="divide-y divide-[#E4E4DE]">
          {activeTasks.map((task) => (
            <div
              key={task.id}
              className="py-3.5 px-3 -mx-3 rounded-md hover:bg-white/80 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#68738A] tabular-nums mb-1">
                    <span className="uppercase tracking-[0.04em] text-[#3157C8] font-medium">
                      {task.dayOfWeek}
                    </span>
                    <span className="text-[#CECEC7]" aria-hidden="true">·</span>
                    <span>{task.track}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('weekly-tasks')}
                    className="text-sm font-medium text-[#17233B] hover:text-[#3157C8] transition-colors text-left cursor-pointer leading-snug"
                  >
                    {task.title}
                  </button>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#68738A] tabular-nums">
                    <span>Due {task.dueDate}</span>
                    <span className="text-[#CECEC7]" aria-hidden="true">·</span>
                    <span className={task.priority === 'High' ? 'font-medium text-[#A87224]' : ''}>
                      {task.priority} Priority
                    </span>
                  </div>
                </div>

                <StatusText
                  variant="inline"
                  label={task.status}
                  tone={STATUS_TONE[task.status]}
                  className="pt-0.5"
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4">
          <EmptyState
            className="w-full"
            icon={<CheckCircle2 className="w-5 h-5 text-[#168568]" />}
            title="All sprint tasks completed"
            description={`Every assigned task in Week ${activeWeek} has been marked completed.`}
          />
        </div>
      )}

      <div className="mt-1 pt-3 border-t border-[#DEDED8] flex items-center justify-between text-xs text-[#68738A] tabular-nums">
        <span>{activeTasks.length} open in sprint</span>
        <span>{completedCount} completed</span>
      </div>
    </section>
  );
};
