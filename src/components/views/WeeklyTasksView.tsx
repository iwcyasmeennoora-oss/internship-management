import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  Github,
  Globe,
  PlaySquare,
  Save,
  Square,
  Video,
} from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { WeeklyTaskItem } from '../../types/portal';
import { isValidHttpUrl } from '../../utils/validation';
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
  const {
    internWeeklyTasks,
    toggleInternTaskComplete,
    updateInternTaskLinks,
    fridayDemoPackage,
    saveFridayDemoPackage,
    showToast,
  } = usePortalState();

  const [dayFilter, setDayFilter] = useState<DayFilter>('All');
  const [reqFilter, setReqFilter] = useState<RequirementFilter>('All');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(internWeeklyTasks[0]?.id ?? '');

  // Selected Task Links Editor
  const [taskGithubInput, setTaskGithubInput] = useState('');
  const [taskLiveInput, setTaskLiveInput] = useState('');
  const [taskVideoInput, setTaskVideoInput] = useState('');
  const [taskLinkError, setTaskLinkError] = useState<string | null>(null);

  // Friday Demonstration Package State (Persisted Demo)
  const [fridayGithub, setFridayGithub] = useState(fridayDemoPackage.githubUrl);
  const [fridayLiveUrl, setFridayLiveUrl] = useState(fridayDemoPackage.liveUrl);
  const [fridayVideoUrl, setFridayVideoUrl] = useState(fridayDemoPackage.videoUrl);
  const [fridayError, setFridayError] = useState<string | null>(null);
  const [fridayDemoPrepared, setFridayDemoPrepared] = useState(fridayDemoPackage.prepared);

  useEffect(() => {
    setFridayGithub(fridayDemoPackage.githubUrl);
    setFridayLiveUrl(fridayDemoPackage.liveUrl);
    setFridayVideoUrl(fridayDemoPackage.videoUrl);
    setFridayDemoPrepared(fridayDemoPackage.prepared);
  }, [fridayDemoPackage]);

  const filteredTasks = useMemo(() => {
    return internWeeklyTasks.filter((task) => {
      const dayMatch = dayFilter === 'All' || task.dayOfWeek === dayFilter;
      const reqMatch = reqFilter === 'All' || task.requirementLevel === reqFilter;
      return dayMatch && reqMatch;
    });
  }, [internWeeklyTasks, dayFilter, reqFilter]);

  const activeTask =
    filteredTasks.find((t) => t.id === selectedTaskId) ?? filteredTasks[0] ?? null;

  useEffect(() => {
    if (!activeTask) return;
    setTaskGithubInput(activeTask.githubUrl);
    setTaskLiveInput(activeTask.liveUrl);
    setTaskVideoInput(activeTask.videoUrl);
    setTaskLinkError(null);
  }, [activeTask]);

  const mandatoryTasks = internWeeklyTasks.filter((t) => t.requirementLevel === 'Mandatory');
  const internCompletedCount = mandatoryTasks.filter((t) => t.internMarkedComplete).length;
  const reviewerAcceptedCount = mandatoryTasks.filter(
    (t) => t.reviewerStatus === 'Accepted'
  ).length;

  const internPct = Math.round(
    (internCompletedCount / Math.max(1, mandatoryTasks.length)) * 100
  );
  const reviewerPct = Math.round(
    (reviewerAcceptedCount / Math.max(1, mandatoryTasks.length)) * 100
  );

  const handleToggleComplete = (task: WeeklyTaskItem) => {
    toggleInternTaskComplete(task.id);
    showToast(
      'info',
      task.internMarkedComplete
        ? `Unmarked "${task.title}" in local demo checklist.`
        : `Marked "${task.title}" ready for reviewer inspection.`
    );
  };

  const handleSaveTaskLinks = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask) return;
    if (taskGithubInput.trim() && !isValidHttpUrl(taskGithubInput)) {
      const msg = 'Task GitHub URL must start with http:// or https://.';
      setTaskLinkError(msg);
      showToast('error', msg);
      return;
    }
    if (taskLiveInput.trim() && !isValidHttpUrl(taskLiveInput)) {
      const msg = 'Task Live URL must start with http:// or https://.';
      setTaskLinkError(msg);
      showToast('error', msg);
      return;
    }
    if (taskVideoInput.trim() && !isValidHttpUrl(taskVideoInput)) {
      const msg = 'Video URL must start with http:// or https://.';
      setTaskLinkError(msg);
      showToast('error', msg);
      return;
    }
    setTaskLinkError(null);
    updateInternTaskLinks(
      activeTask.id,
      taskGithubInput.trim(),
      taskLiveInput.trim(),
      taskVideoInput.trim()
    );
    showToast('success', `Saved deliverable links for ${activeTask.dayOfWeek} task (Demo).`);
  };

  const handleSaveFridayDemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidHttpUrl(fridayGithub)) {
      const msg = 'Friday GitHub Repository URL must be a valid HTTP/HTTPS link.';
      setFridayError(msg);
      showToast('error', msg);
      return;
    }
    if (!isValidHttpUrl(fridayLiveUrl)) {
      const msg = 'Friday Live Deployed URL must be a valid HTTP/HTTPS link.';
      setFridayError(msg);
      showToast('error', msg);
      return;
    }
    if (fridayVideoUrl.trim() && !isValidHttpUrl(fridayVideoUrl)) {
      const msg = 'Friday Demo Video URL must start with http:// or https://.';
      setFridayError(msg);
      showToast('error', msg);
      return;
    }
    setFridayError(null);
    saveFridayDemoPackage({
      githubUrl: fridayGithub.trim(),
      liveUrl: fridayLiveUrl.trim(),
      videoUrl: fridayVideoUrl.trim(),
      prepared: true,
    });
    setFridayDemoPrepared(true);
    showToast('success', 'Friday demonstration package staged in local demo storage.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Tasks"
        subtitle="Week 6 Monday–Friday task board, deliverable links, and Friday demonstration requirements."
        breadcrumbSection="Weekly Tasks"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Toggling task completion or saving deliverable URLs persists only in local frontend demonstration storage. Reviewer acceptance remains an independent reviewer-controlled status." />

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
              {internWeeklyTasks.length - mandatoryTasks.length} optional task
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
                      <span>
                        Due {task.dueDate} ({task.deadlineTime})
                      </span>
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
                        handleToggleComplete(task);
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

                {/* Inline Link Editor for Active Task */}
                <form
                  onSubmit={handleSaveTaskLinks}
                  noValidate
                  className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 text-xs"
                >
                  <div className="font-semibold text-[#0B1530]">Task Deliverable Links (Demo)</div>
                  <div>
                    <label
                      htmlFor="task-gh-edit"
                      className="text-[#64748B] inline-flex items-center gap-1.5 mb-1"
                    >
                      <Github className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>GitHub Link</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="task-gh-edit"
                        type="url"
                        value={taskGithubInput}
                        onChange={(e) => {
                          setTaskGithubInput(e.target.value);
                          setTaskLinkError(null);
                        }}
                        placeholder="https://github.com/..."
                        className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 text-[#0B1530]"
                      />
                      {activeTask.githubUrl && (
                        <a
                          href={activeTask.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-8 px-2.5 rounded-lg border border-slate-200 inline-flex items-center text-[#2563EB] hover:bg-[#F5F7FC]"
                          aria-label="Open attached GitHub URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="task-live-edit"
                      className="text-[#64748B] inline-flex items-center gap-1.5 mb-1"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Live URL</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="task-live-edit"
                        type="url"
                        value={taskLiveInput}
                        onChange={(e) => {
                          setTaskLiveInput(e.target.value);
                          setTaskLinkError(null);
                        }}
                        placeholder="https://preview..."
                        className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 text-[#0B1530]"
                      />
                      {activeTask.liveUrl && (
                        <a
                          href={activeTask.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-8 px-2.5 rounded-lg border border-slate-200 inline-flex items-center text-[#2563EB] hover:bg-[#F5F7FC]"
                          aria-label="Open attached Live URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {activeTask.videoRequired && (
                    <div>
                      <label
                        htmlFor="task-vid-edit"
                        className="text-[#64748B] inline-flex items-center gap-1.5 mb-1"
                      >
                        <Video className="w-3.5 h-3.5 text-[#6D43E8]" aria-hidden="true" />
                        <span>Demo Video URL</span>
                      </label>
                      <input
                        id="task-vid-edit"
                        type="url"
                        value={taskVideoInput}
                        onChange={(e) => {
                          setTaskVideoInput(e.target.value);
                          setTaskLinkError(null);
                        }}
                        placeholder="https://video-demo.example/..."
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-[#0B1530]"
                      />
                    </div>
                  )}

                  {taskLinkError && <p className="text-[11px] text-rose-700 font-medium">{taskLinkError}</p>}

                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1530] hover:bg-[#111C36] text-white text-xs font-medium cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save Task Links (Demo)</span>
                  </button>
                </form>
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

              <form onSubmit={handleSaveFridayDemo} noValidate className="mt-4 space-y-3">
                <div>
                  <label htmlFor="fri-github" className="block text-xs font-medium text-[#0B1530] mb-1">
                    GitHub Repository URL *
                  </label>
                  <input
                    id="fri-github"
                    type="url"
                    value={fridayGithub}
                    onChange={(e) => {
                      setFridayGithub(e.target.value);
                      setFridayError(null);
                    }}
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
                    onChange={(e) => {
                      setFridayLiveUrl(e.target.value);
                      setFridayError(null);
                    }}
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
                    onChange={(e) => {
                      setFridayVideoUrl(e.target.value);
                      setFridayError(null);
                    }}
                    placeholder="https://video-demo.example/week6-walkthrough"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {fridayError && (
                  <p className="text-[11px] text-rose-700 font-medium">{fridayError}</p>
                )}

                {fridayDemoPrepared && (
                  <div className="rounded-lg bg-[#F5F7FC] border border-slate-200 px-3 py-2 text-xs text-[#0B1530]">
                    Friday demo checklist updated in local demonstration storage (not submitted to a server).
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
