import React from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { PortalSectionId, WeeklyTaskItem } from '../../types/portal';
import { StatusText, StatusTone } from '../common/StatusText';
import { EmptyState, SectionHeader, SurfaceCard } from '../common/SurfaceCard';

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
    <SurfaceCard className="flex flex-col flex-1">
      <SectionHeader
        title="Upcoming Tasks"
        description={`Week ${activeWeek} active sprint priorities`}
        action={
          <button
            type="button"
            onClick={() => onNavigate('weekly-tasks')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2554C7] hover:text-[#1D44A6] cursor-pointer whitespace-nowrap"
          >
            <span>All tasks</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      {activeTasks.length > 0 ? (
        <div className="divide-y divide-[#EEF1F6] flex-1">
          {activeTasks.map((task) => (
            <div key={task.id} className="py-3.5 first:pt-4 last:pb-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('weekly-tasks')}
                    className="text-sm font-medium text-[#0F1728] hover:text-[#2554C7] transition-colors text-left cursor-pointer leading-snug"
                  >
                    {task.title}
                  </button>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#667085] tabular-nums">
                    <span>{task.track}</span>
                    <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                    <span>Due {task.dueDate}</span>
                    <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                    <span className={task.priority === 'High' ? 'font-medium text-[#9C5B11]' : ''}>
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
        <div className="mt-4 flex-1 flex items-center">
          <EmptyState
            className="w-full"
            icon={<CheckCircle2 className="w-5 h-5 text-[#127A5A]" />}
            title="All sprint tasks completed"
            description={`Every assigned task in Week ${activeWeek} has been marked completed.`}
          />
        </div>
      )}

      <div className="mt-3 pt-3.5 border-t border-[#EEF1F6] flex items-center justify-between text-xs text-[#667085] tabular-nums">
        <span>{activeTasks.length} open in sprint</span>
        <span>{completedCount} completed</span>
      </div>
    </SurfaceCard>
  );
};
