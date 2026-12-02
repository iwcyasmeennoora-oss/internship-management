import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  Github,
  Globe,
  PlaySquare,
  Square,
  Video,
} from 'lucide-react';
import { SAMPLE_WEEKLY_TASKS } from '../../data/samplePortalData';
import { WeeklyTaskItem } from '../../types/portal';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface WeeklyTasksViewProps {
  onNavigateDashboard: () => void;
}

type DayFilter = 'All' | WeeklyTaskItem['dayOfWeek'];
type RequirementFilter = 'All' | 'Mandatory' | 'Optional';

const REVIEWER_TONE: Record<WeeklyTaskItem['reviewerStatus'], StatusTone> = {
  Accepted: 'success',
  'Pending Review': 'info',
  'Needs Revision': 'warning',
  'Not Submitted': 'neutral',
};

const DAYS_ORDER: WeeklyTaskItem['dayOfWeek'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

export const WeeklyTasksView: React.FC<WeeklyTasksViewProps> = ({ onNavigateDashboard }) => {
  const [tasks, setTasks] = useState<WeeklyTaskItem[]>(SAMPLE_WEEKLY_TASKS);
  const [dayFilter, setDayFilter] = useState<DayFilter>('All');
  const [reqFilter, setReqFilter] = useState<RequirementFilter>('All');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(SAMPLE_WEEKLY_TASKS[0].id);

  // Friday Demonstration Package State (Local Demo)
  const [fridayGithub, setFridayGithub] = useState(
    'https://github.com/example-intern/vireleo-sample'
  );
  const [fridayLiveUrl, setFridayLiveUrl] = useState(
    'https://preview-sample.vireleo.example/week6-demo'
  );
  const [fridayVideoUrl, setFridayVideoUrl] = useState('');
  const [fridayDemoPrepared, setFridayDemoPrepared] = useState(false);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const dayMatch = dayFilter === 'All' || task.dayOfWeek === dayFilter;
      const reqMatch = reqFilter === 'All' || task.requirementLevel === reqFilter;
      return dayMatch && reqMatch;
    });
  }, [tasks, dayFilter, reqFilter]);

  const activeTask =
    filteredTasks.find((t) => t.id === selectedTaskId) ?? filteredTasks[0] ?? null;

  const mandatoryTasks = tasks.filter((t) => t.requirementLevel === 'Mandatory');
  const internCompletedCount = mandatoryTasks.filter((t) => t.internMarkedComplete).length;
  const reviewerAcceptedCount = mandatoryTasks.filter(
    (t) => t.reviewerStatus === 'Accepted'
  ).length;

  const internPct = Math.round((internCompletedCount / mandatoryTasks.length) * 100);
  const reviewerPct = Math.round((reviewerAcceptedCount / mandatoryTasks.length) * 100);

  const handleToggleInternComplete = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextComplete = !task.internMarkedComplete;
        return {
          ...task,
          internMarkedComplete: nextComplete,
          status: nextComplete
            ? task.reviewerStatus === 'Accepted'
              ? 'Completed'
              : 'In Review'
            : 'In Progress',
          reviewerStatus:
            task.reviewerStatus === 'Accepted'
              ? 'Accepted'
              : nextComplete
                ? 'Pending Review'
                : 'Not Submitted',
        };
      })
    );
  };

  const handleSaveFridayDemo = (e: React.FormEvent) => {
    e.preventDefault();
    setFridayDemoPrepared(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Tasks"
        subtitle="Week 6 Monday–Friday task board, deliverable links, and Friday demonstration requirements."
        breadcrumbSection="Weekly Tasks"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Toggling task completion or saving Friday demonstration links updates local frontend state only. Reviewer acceptance remains an independent reviewer-controlled status." />

      {/* Current Week Overview with Dual Progress Distinction */}
      <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="text-xs font-medium text-[#2563EB]">Current Week Overview · Week 06</div>
            <h2 className="text-lg font-semibold text-[#0B1530] mt-0.5">
              Phase 2 Portal Modules &amp; Mid-Term Demonstration Sprint
            </h2>
            <p className="text-xs text-[#64748B] mt-1 tabular-nums">
              Nov 30 – Dec 04, 2026 · {mandatoryTasks.length} mandatory tasks ·{' '}
              {tasks.length - mandatoryTasks.length} optional task
            </p>
          </div>
          <div className="text-xs text-[#64748B] md:text-right tabular-nums">
            <div>Friday Demo Deadline</div>
            <div className="font-mono font-semibold text-[#0B1530] mt-0.5">
              Dec 04, 2026 · 03:00 PM
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Intern Self-Marked Progress */}
          <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0B1530]">
                1. Marked Complete by Intern (Self-Reported)
              </span>
              <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                {internCompletedCount} / {mandatoryTasks.length} ({internPct}%)
              </span>
            </div>
            <div className="mt-2.5 w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2563EB] rounded-full transition-all"
                style={{ width: `${internPct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#64748B]">
              Indicates tasks you have marked ready for evaluation. Does not grant final credit.
            </p>
          </div>

          {/* Reviewer Accepted Progress */}
          <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0B1530]">
                2. Accepted by Reviewer (Verified Sign-Off)
              </span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {reviewerAcceptedCount} / {mandatoryTasks.length} ({reviewerPct}%)
              </span>
            </div>
            <div className="mt-2.5 w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${reviewerPct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#64748B]">
              Only deliverables formally approved by your mentor count toward verified weekly completion.
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
          {(['All', ...DAYS_ORDER] as DayFilter[]).map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setDayFilter(day)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                dayFilter === day
                  ? 'bg-[#0B1530] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              {day === 'All' ? 'Mon–Fri (All)' : day}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center p-1 bg-white rounded-lg border border-slate-200">
          {(['All', 'Mandatory', 'Optional'] as RequirementFilter[]).map((req) => (
            <button
              key={req}
              type="button"
              onClick={() => setReqFilter(req)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                reqFilter === req
                  ? 'bg-[#6D43E8] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              {req}
            </button>
          ))}
        </div>
      </div>

      {/* Monday–Friday Task Cards + Detail Panel */}
      {filteredTasks.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-3">
            {filteredTasks.map((task) => {
              const isSelected = activeTask?.id === task.id;
              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedTaskId(task.id);
                    }
                  }}
                  className={`bg-white rounded-xl border p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#2563EB] ring-1 ring-[#2563EB]/25'
                      : 'border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] tabular-nums">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold text-[#0B1530]">{task.dayOfWeek}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          task.requirementLevel === 'Mandatory'
                            ? 'font-semibold text-[#6D43E8]'
                            : 'font-medium text-[#64748B]'
                        }
                      >
                        {task.requirementLevel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Due {task.dueDate} ({task.deadlineTime})</span>
                    </div>
                    <StatusText
                      label={`Reviewer: ${task.reviewerStatus}`}
                      tone={REVIEWER_TONE[task.reviewerStatus]}
                    />
                  </div>

                  <div className="mt-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#0B1530]">{task.title}</h3>
                      <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleInternComplete(task.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium shrink-0 cursor-pointer transition-colors ${
                        task.internMarkedComplete
                          ? 'bg-[#2563EB]/10 border-[#2563EB]/30 text-[#2563EB]'
                          : 'bg-white border-slate-200 text-[#64748B] hover:text-[#0B1530]'
                      }`}
                      aria-label={
                        task.internMarkedComplete
                          ? 'Unmark intern completion'
                          : 'Mark task complete as intern'
                      }
                    >
                      {task.internMarkedComplete ? (
                        <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{task.internMarkedComplete ? 'Marked Done' : 'Mark Done'}</span>
                    </button>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B] tabular-nums">
                    <span>Track: {task.track}</span>
                    <span>Effort: {task.estimatedHours}h</span>
                    <span>GitHub: {task.githubUrl ? 'Attached' : 'Pending'}</span>
                    <span>Live URL: {task.liveUrl ? 'Attached' : 'Pending'}</span>
                    {task.videoRequired && (
                      <span className="text-[#6D43E8] font-medium">Friday Video Required</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Task Detail & Friday Demo Sidebar */}
          <div className="lg:col-span-5 space-y-5">
            {activeTask && (
              <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs">
                  <span className="font-medium text-[#64748B]">
                    {activeTask.dayOfWeek} · {activeTask.requirementLevel}
                  </span>
                  <StatusText
                    label={activeTask.reviewerStatus}
                    tone={REVIEWER_TONE[activeTask.reviewerStatus]}
                  />
                </div>

                <h3 className="text-base font-semibold text-[#0B1530] mt-4">
                  {activeTask.title}
                </h3>
                <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
                  {activeTask.description}
                </p>

                <dl className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Deadline</dt>
                    <dd className="mt-1 font-medium text-[#0B1530] tabular-nums">
                      {activeTask.dueDate} · {activeTask.deadlineTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Intern State</dt>
                    <dd className="mt-1 font-medium text-[#0B1530]">
                      {activeTask.internMarkedComplete ? 'Marked Complete' : 'In Progress'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Reviewer State</dt>
                    <dd className="mt-1 font-medium text-[#0B1530]">
                      {activeTask.reviewerStatus}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Estimated Hours</dt>
                    <dd className="mt-1 font-mono font-medium text-[#0B1530] tabular-nums">
                      {activeTask.estimatedHours} hrs
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B] inline-flex items-center gap-1.5">
                      <Github className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>GitHub Link</span>
                    </span>
                    {activeTask.githubUrl ? (
                      <a
                        href={activeTask.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#2563EB] hover:underline inline-flex items-center gap-1 truncate max-w-[210px]"
                      >
                        <span className="truncate">{activeTask.githubUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-[#64748B]">Not yet attached</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B] inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Live URL</span>
                    </span>
                    {activeTask.liveUrl ? (
                      <a
                        href={activeTask.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#2563EB] hover:underline inline-flex items-center gap-1 truncate max-w-[210px]"
                      >
                        <span className="truncate">{activeTask.liveUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-[#64748B]">Not yet attached</span>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Friday Demonstration Section */}
            <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-semibold text-[#0B1530]">
                    Friday Demonstration Package
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Required GitHub, Live URL &amp; Video Walkthrough before Friday 03:00 PM
                  </p>
                </div>
                <Video className="w-4 h-4 text-[#6D43E8] shrink-0" aria-hidden="true" />
              </div>

              <form onSubmit={handleSaveFridayDemo} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="fri-github" className="block text-xs font-medium text-[#0B1530] mb-1">
                    GitHub Repository URL *
                  </label>
                  <input
                    id="fri-github"
                    type="url"
                    value={fridayGithub}
                    onChange={(e) => setFridayGithub(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label htmlFor="fri-live" className="block text-xs font-medium text-[#0B1530] mb-1">
                    Live Deployed Preview URL *
                  </label>
                  <input
                    id="fri-live"
                    type="url"
                    value={fridayLiveUrl}
                    onChange={(e) => setFridayLiveUrl(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label htmlFor="fri-video" className="block text-xs font-medium text-[#0B1530] mb-1">
                    Friday Demo Video URL (5-min Walkthrough)
                  </label>
                  <input
                    id="fri-video"
                    type="url"
                    value={fridayVideoUrl}
                    onChange={(e) => setFridayVideoUrl(e.target.value)}
                    placeholder="https://video-demo.example/week6-walkthrough"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {fridayDemoPrepared && (
                  <div className="rounded-lg bg-[#F5F7FC] border border-slate-200 px-3 py-2 text-xs text-[#0B1530]">
                    Friday demo checklist updated in local preview state (not submitted to a server).
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-[#6D43E8] hover:bg-[#5b35cb] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <PlaySquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Stage Friday Demo Links (Demo)</span>
                </button>
              </form>
            </section>
          </div>
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-slate-200/90 p-10 text-center">
          <p className="text-sm font-semibold text-[#0B1530]">No tasks match these filters</p>
          <p className="text-xs text-[#64748B] mt-1">
            Reset the day or requirement filter to inspect Monday–Friday tasks.
          </p>
        </section>
      )}
    </div>
  );
};
