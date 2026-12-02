import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  ExternalLink,
  Github,
  Globe,
  Linkedin,
  PlaySquare,
  Save,
  Send,
  Square,
  Video,
} from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { WeeklyTaskItem } from '../../types/portal';
import { formatDisplayDate, isValidHttpUrl } from '../../utils/validation';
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
  Rejected: 'danger',
  'Not Submitted': 'neutral',
};

const PACK_SUB_TONE: Record<string, StatusTone> = {
  Accepted: 'success',
  'Pending Review': 'info',
  'Needs Revision': 'warning',
  Rejected: 'danger',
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
    internProfile,
    isAccountDeactivated,
    internAssignedTaskPacks,
    internWeeklyTasks,
    adminWeeklySubmissions,
    toggleInternTaskComplete,
    updateInternTaskLinks,
    fridayDemoPackage,
    saveFridayDemoPackage,
    submitWeeklyPack,
    showToast,
  } = usePortalState();

  const [selectedPackId, setSelectedPackId] = useState<string>(
    internAssignedTaskPacks[0]?.id ?? 'pack-w6'
  );
  const [dayFilter, setDayFilter] = useState<DayFilter>('All');
  const [reqFilter, setReqFilter] = useState<RequirementFilter>('All');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(internWeeklyTasks[0]?.id ?? '');

  // Selected Task Links Editor
  const [taskGithubInput, setTaskGithubInput] = useState('');
  const [taskLiveInput, setTaskLiveInput] = useState('');
  const [taskVideoInput, setTaskVideoInput] = useState('');
  const [taskLinkError, setTaskLinkError] = useState<string | null>(null);

  // Weekly Pack / Friday Demonstration Deliverable Package State
  const [fridayGithub, setFridayGithub] = useState(fridayDemoPackage.githubUrl);
  const [fridayLiveUrl, setFridayLiveUrl] = useState(fridayDemoPackage.liveUrl);
  const [fridayVideoUrl, setFridayVideoUrl] = useState(fridayDemoPackage.videoUrl);
  const [linkedInProofUrl, setLinkedInProofUrl] = useState('');
  const [packNotes, setPackNotes] = useState('');
  const [fridayError, setFridayError] = useState<string | null>(null);
  const [fridayDemoPrepared, setFridayDemoPrepared] = useState(fridayDemoPackage.prepared);

  useEffect(() => {
    if (
      internAssignedTaskPacks.length > 0 &&
      !internAssignedTaskPacks.some((p) => p.id === selectedPackId)
    ) {
      setSelectedPackId(internAssignedTaskPacks[0].id);
    }
  }, [internAssignedTaskPacks, selectedPackId]);

  const activePack = useMemo(
    () =>
      internAssignedTaskPacks.find((p) => p.id === selectedPackId) ??
      internAssignedTaskPacks[0] ??
      null,
    [internAssignedTaskPacks, selectedPackId]
  );

  const packTasks = useMemo(() => {
    if (!activePack) return internWeeklyTasks;
    return internWeeklyTasks.filter(
      (task) =>
        task.packId === activePack.id ||
        (!task.packId && activePack.id === 'pack-w6' && task.weekNumber === activePack.weekNumber)
    );
  }, [internWeeklyTasks, activePack]);

  const activeAdminSubmission = useMemo(() => {
    if (!activePack) return null;
    const internId = internProfile.internId ?? 'int-101';
    return (
      adminWeeklySubmissions.find(
        (s) =>
          (s.internId ? s.internId === internId : s.internName === internProfile.fullName) &&
          (s.packId === activePack.id || (!s.packId && s.weekNumber === activePack.weekNumber))
      ) ?? null
    );
  }, [adminWeeklySubmissions, activePack, internProfile.fullName, internProfile.internId]);

  useEffect(() => {
    if (activeAdminSubmission) {
      setFridayGithub(activeAdminSubmission.githubUrl || fridayDemoPackage.githubUrl);
      setFridayLiveUrl(activeAdminSubmission.liveUrl || fridayDemoPackage.liveUrl);
      setFridayVideoUrl(activeAdminSubmission.fridayVideoUrl || fridayDemoPackage.videoUrl);
      setLinkedInProofUrl(activeAdminSubmission.linkedInProofUrl || '');
    } else if (activePack?.id === 'pack-w6') {
      setFridayGithub(fridayDemoPackage.githubUrl);
      setFridayLiveUrl(fridayDemoPackage.liveUrl);
      setFridayVideoUrl(fridayDemoPackage.videoUrl);
      setLinkedInProofUrl('');
    } else {
      setFridayGithub('');
      setFridayLiveUrl('');
      setFridayVideoUrl('');
      setLinkedInProofUrl('');
    }
    setFridayDemoPrepared(fridayDemoPackage.prepared);
    setFridayError(null);
  }, [activePack?.id, activeAdminSubmission, fridayDemoPackage]);

  const filteredTasks = useMemo(() => {
    return packTasks.filter((task) => {
      const dayMatch = dayFilter === 'All' || task.dayOfWeek === dayFilter;
      const reqMatch = reqFilter === 'All' || task.requirementLevel === reqFilter;
      return dayMatch && reqMatch;
    });
  }, [packTasks, dayFilter, reqFilter]);

  const activeTask =
    filteredTasks.find((t) => t.id === selectedTaskId) ?? filteredTasks[0] ?? null;

  useEffect(() => {
    if (!activeTask) return;
    setTaskGithubInput(activeTask.githubUrl);
    setTaskLiveInput(activeTask.liveUrl);
    setTaskVideoInput(activeTask.videoUrl);
    setTaskLinkError(null);
  }, [activeTask]);

  const mandatoryTasks = packTasks.filter((t) => t.requirementLevel === 'Mandatory');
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

  const requireGithub = activePack?.requireGithub ?? true;
  const requireLiveUrl = activePack?.requireLiveUrl ?? true;
  const requireFridayDemo = activePack?.requireFridayDemo ?? true;
  const requireLinkedIn = activePack?.requireLinkedIn ?? false;

  const isLockedSubmitted =
    activeAdminSubmission?.status === 'Pending Review' ||
    activeAdminSubmission?.status === 'Accepted';

  const handleToggleComplete = (task: WeeklyTaskItem) => {
    if (isAccountDeactivated) {
      showToast('error', 'Account is deactivated. Task updates are disabled.');
      return;
    }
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
    if (isAccountDeactivated) {
      showToast('error', 'Account is deactivated. Link updates are disabled.');
      return;
    }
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

  const validatePackLinks = (): string | null => {
    if (requireGithub && !isValidHttpUrl(fridayGithub)) {
      return 'GitHub Repository URL must be a valid HTTP/HTTPS link.';
    }
    if (!requireGithub && fridayGithub.trim() && !isValidHttpUrl(fridayGithub)) {
      return 'GitHub Repository URL must start with http:// or https://.';
    }
    if (requireLiveUrl && !isValidHttpUrl(fridayLiveUrl)) {
      return 'Live Deployed Preview URL must be a valid HTTP/HTTPS link.';
    }
    if (!requireLiveUrl && fridayLiveUrl.trim() && !isValidHttpUrl(fridayLiveUrl)) {
      return 'Live Deployed Preview URL must start with http:// or https://.';
    }
    if (requireFridayDemo && !isValidHttpUrl(fridayVideoUrl)) {
      return 'Friday Demo Video URL is required and must start with http:// or https://.';
    }
    if (!requireFridayDemo && fridayVideoUrl.trim() && !isValidHttpUrl(fridayVideoUrl)) {
      return 'Friday Demo Video URL must start with http:// or https://.';
    }
    if (requireLinkedIn && !isValidHttpUrl(linkedInProofUrl)) {
      return 'LinkedIn Post Proof URL is required for this weekly task pack.';
    }
    if (!requireLinkedIn && linkedInProofUrl.trim() && !isValidHttpUrl(linkedInProofUrl)) {
      return 'LinkedIn Post Proof URL must start with http:// or https://.';
    }
    return null;
  };

  const handleSaveFridayDemo = () => {
    if (isAccountDeactivated) {
      showToast('error', 'Account is deactivated. Staging links is disabled.');
      return;
    }
    if (fridayGithub.trim() && !isValidHttpUrl(fridayGithub)) {
      const msg = 'GitHub Repository URL must start with http:// or https://.';
      setFridayError(msg);
      showToast('error', msg);
      return;
    }
    if (fridayLiveUrl.trim() && !isValidHttpUrl(fridayLiveUrl)) {
      const msg = 'Live Deployed Preview URL must start with http:// or https://.';
      setFridayError(msg);
      showToast('error', msg);
      return;
    }
    if (fridayVideoUrl.trim() && !isValidHttpUrl(fridayVideoUrl)) {
      const msg = 'Demo Video URL must start with http:// or https://.';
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
    showToast('success', 'Deliverable links staged in local demo storage.');
  };

  const handleSubmitWeeklyPack = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAccountDeactivated) {
      showToast('error', 'Account is deactivated. Weekly pack submission is disabled.');
      return;
    }
    if (!activePack) return;

    const linkErr = validatePackLinks();
    if (linkErr) {
      setFridayError(linkErr);
      showToast('error', linkErr);
      return;
    }

    const result = submitWeeklyPack({
      packId: activePack.id,
      weekNumber: activePack.weekNumber,
      githubUrl: fridayGithub.trim(),
      liveUrl: fridayLiveUrl.trim(),
      fridayVideoUrl: fridayVideoUrl.trim(),
      linkedInProofUrl: linkedInProofUrl.trim(),
      notes: packNotes.trim(),
    });

    if (!result.ok) {
      const msg = result.error ?? 'Unable to submit weekly task pack.';
      setFridayError(msg);
      showToast('error', msg);
      return;
    }

    setFridayError(null);
    setPackNotes('');
    showToast(
      'success',
      `Submitted Week ${activePack.weekNumber} pack for Admin Weekly Submission Review (Demo).`
    );
  };

  const activeWeekNum = activePack?.weekNumber ?? 6;
  const activePackTitle =
    activePack?.title ?? 'Phase 2 Portal Modules & Mid-Term Demonstration Sprint';
  const activeDateRange = activePack
    ? `${formatDisplayDate(activePack.startDate)} – ${formatDisplayDate(activePack.endDate)}`
    : 'Nov 30 – Dec 04, 2026';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Tasks"
        subtitle="Assigned Monday–Friday task packs, deliverable links, and formal weekly submission workflow."
        breadcrumbSection="Weekly Tasks"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Published weekly task packs from Admin Weekly Task Builder appear here automatically. Submitting a weekly pack queues it for Admin Weekly Submission Review in local browser state." />

      {/* Assigned Weekly Task Packs Selector */}
      {internAssignedTaskPacks.length > 0 && (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-4 shadow-[0_1px_2px_rgba(16,28,54,0.03)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#17233B]">
              Assigned Weekly Task Packs ({internAssignedTaskPacks.length})
            </div>
            <p className="font-support text-[11px] text-[#68738A]">
              Switch between published packs assigned to your cohort or intern profile
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {internAssignedTaskPacks.map((pack) => {
              const isCurrent = activePack?.id === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => {
                    setSelectedPackId(pack.id);
                    setDayFilter('All');
                    setReqFilter('All');
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#101C36] border-[#101C36] text-white'
                      : 'bg-[#FAF9F6] border-[#E8E8E5] text-[#17233B] hover:bg-[#F5F4F0]'
                  }`}
                >
                  Week {String(pack.weekNumber).padStart(2, '0')} · {pack.title.split('—')[0].trim()}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Current Week Overview with Dual Progress Distinction */}
      <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#EFEFE9]">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-[#3157C8]">
                Weekly Pack Overview · Week {String(activeWeekNum).padStart(2, '0')}
              </span>
              {activeAdminSubmission && (
                <StatusText
                  label={`Pack Submission: ${activeAdminSubmission.status} (${activeAdminSubmission.version ?? 'v1.0'})`}
                  tone={PACK_SUB_TONE[activeAdminSubmission.status] ?? 'info'}
                />
              )}
            </div>
            <h2 className="font-display text-lg font-semibold text-[#17233B] mt-1">{activePackTitle}</h2>
            <p className="font-support text-xs text-[#68738A] mt-1 tabular-nums">
              {activeDateRange} · {mandatoryTasks.length} mandatory task
              {mandatoryTasks.length === 1 ? '' : 's'} ·{' '}
              {packTasks.length - mandatoryTasks.length} optional task
              {packTasks.length - mandatoryTasks.length === 1 ? '' : 's'}
            </p>
            {activePack?.rubric && (
              <p className="text-[11px] text-[#68738A] mt-1">
                <strong className="text-[#17233B]">Rubric:</strong> {activePack.rubric}
              </p>
            )}
          </div>
          <div className="text-xs text-[#68738A] md:text-right tabular-nums shrink-0">
            <div>Friday Demo Deadline</div>
            <div className="font-mono font-semibold text-[#17233B] mt-0.5">
              {activePack ? `${formatDisplayDate(activePack.endDate)} · 03:00 PM` : 'Dec 04, 2026 · 03:00 PM'}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Intern Self-Marked Progress */}
          <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#17233B]">
                1. Marked Complete by Intern (Self-Reported)
              </span>
              <span className="font-mono font-semibold text-[#3157C8] tabular-nums">
                {internCompletedCount} / {mandatoryTasks.length} ({internPct}%)
              </span>
            </div>
            <div className="mt-2.5 w-full h-2 bg-[#E8E8E5] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#3157C8] rounded-full transition-all"
                style={{ width: `${internPct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#68738A]">
              Indicates tasks you have marked ready for evaluation. Does not grant final credit.
            </p>
          </div>

          {/* Reviewer Accepted Progress */}
          <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#17233B]">
                2. Accepted by Reviewer (Verified Sign-Off)
              </span>
              <span className="font-mono font-semibold text-[#168568] tabular-nums">
                {reviewerAcceptedCount} / {mandatoryTasks.length} ({reviewerPct}%)
              </span>
            </div>
            <div className="mt-2.5 w-full h-2 bg-[#E8E8E5] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#168568] rounded-full transition-all"
                style={{ width: `${reviewerPct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#68738A]">
              Only deliverables formally approved by your mentor count toward verified weekly completion.
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
          {(['All', ...DAYS_ORDER] as DayFilter[]).map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setDayFilter(day)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                dayFilter === day
                  ? 'bg-[#101C36] text-white'
                  : 'text-[#68738A] hover:text-[#17233B]'
              }`}
            >
              {day === 'All' ? 'Mon–Fri (All)' : day}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center p-1 bg-[#F5F4F0] rounded-lg border border-[#E8E8E5]">
          {(['All', 'Mandatory', 'Optional'] as RequirementFilter[]).map((req) => (
            <button
              key={req}
              type="button"
              onClick={() => setReqFilter(req)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                reqFilter === req
                  ? 'bg-white text-[#17233B] shadow-xs'
                  : 'text-[#68738A] hover:text-[#17233B]'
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
                  className={`bg-white rounded-xl border p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,28,54,0.03)] transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#3157C8] ring-1 ring-[#3157C8]/20'
                      : 'border-[#E8E8E5] hover:border-[#D2D4D9]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#68738A] tabular-nums">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold text-[#17233B]">{task.dayOfWeek}</span>
                      <span className="text-[#E8E8E5]" aria-hidden="true">·</span>
                      <span
                        className={
                          task.requirementLevel === 'Mandatory'
                            ? 'font-semibold text-[#8B78D8]'
                            : 'font-medium text-[#68738A]'
                        }
                      >
                        {task.requirementLevel}
                      </span>
                      <span className="text-[#E8E8E5]" aria-hidden="true">·</span>
                      <span>
                        Due {task.dueDate} ({task.deadlineTime})
                      </span>
                    </div>
                    <StatusText
                      label={`Reviewer: ${task.reviewerStatus}`}
                      tone={REVIEWER_TONE[task.reviewerStatus]}
                      variant="inline"
                    />
                  </div>

                  <div className="mt-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#17233B]">{task.title}</h3>
                      <p className="font-support text-xs text-[#68738A] mt-1 line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isAccountDeactivated}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleComplete(task);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                        task.internMarkedComplete
                          ? 'bg-[#3157C8]/[0.08] border-[#3157C8]/25 text-[#3157C8]'
                          : 'bg-white border-[#E8E8E5] text-[#68738A] hover:text-[#17233B]'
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

                  <div className="mt-3 pt-3 border-t border-[#EFEFE9] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#68738A] tabular-nums">
                    <span>Track: {task.track}</span>
                    <span>Effort: {task.estimatedHours}h</span>
                    <span>GitHub: {task.githubUrl ? 'Attached' : 'Pending'}</span>
                    <span>Live URL: {task.liveUrl ? 'Attached' : 'Pending'}</span>
                    {task.videoRequired && (
                      <span className="text-[#8B78D8] font-medium">Friday Video Required</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Task Detail & Weekly Pack Submission Sidebar */}
          <div className="lg:col-span-5 space-y-5">
            {activeTask && (
              <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9] text-xs">
                  <span className="font-medium text-[#68738A]">
                    {activeTask.dayOfWeek} · {activeTask.requirementLevel}
                  </span>
                  <StatusText
                    label={activeTask.reviewerStatus}
                    tone={REVIEWER_TONE[activeTask.reviewerStatus]}
                  />
                </div>

                <h3 className="font-display text-base font-semibold text-[#17233B] mt-4">
                  {activeTask.title}
                </h3>
                <p className="font-support text-sm text-[#4D5870] mt-2 leading-relaxed">
                  {activeTask.description}
                </p>

                <dl className="mt-4 pt-4 border-t border-[#EFEFE9] grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-[#68738A]">Deadline</dt>
                    <dd className="mt-1 font-mono font-medium text-[#17233B] tabular-nums">
                      {activeTask.dueDate} · {activeTask.deadlineTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#68738A]">Intern State</dt>
                    <dd className="mt-1 font-medium text-[#17233B]">
                      {activeTask.internMarkedComplete ? 'Marked Complete' : 'In Progress'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#68738A]">Reviewer State</dt>
                    <dd className="mt-1 font-medium text-[#17233B]">
                      {activeTask.reviewerStatus}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#68738A]">Estimated Hours</dt>
                    <dd className="mt-1 font-mono font-medium text-[#17233B] tabular-nums">
                      {activeTask.estimatedHours} hrs
                    </dd>
                  </div>
                </dl>

                {/* Inline Link Editor for Active Task */}
                <form
                  onSubmit={handleSaveTaskLinks}
                  noValidate
                  className="mt-4 pt-4 border-t border-[#EFEFE9] space-y-2.5 text-xs"
                >
                  <div className="font-semibold text-[#17233B]">Task Deliverable Links (Demo)</div>
                  <div>
                    <label
                      htmlFor="task-gh-edit"
                      className="text-[#68738A] inline-flex items-center gap-1.5 mb-1"
                    >
                      <Github className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>GitHub Link</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="task-gh-edit"
                        type="url"
                        value={taskGithubInput}
                        disabled={isAccountDeactivated}
                        onChange={(e) => {
                          setTaskGithubInput(e.target.value);
                          setTaskLinkError(null);
                        }}
                        placeholder="https://github.com/..."
                        className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] disabled:bg-[#FAF9F6]"
                      />
                      {activeTask.githubUrl && (
                        <a
                          href={activeTask.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-8 px-2.5 rounded-lg border border-[#E8E8E5] inline-flex items-center text-[#3157C8] hover:bg-[#FAF9F6]"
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
                      className="text-[#68738A] inline-flex items-center gap-1.5 mb-1"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Live URL</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="task-live-edit"
                        type="url"
                        value={taskLiveInput}
                        disabled={isAccountDeactivated}
                        onChange={(e) => {
                          setTaskLiveInput(e.target.value);
                          setTaskLinkError(null);
                        }}
                        placeholder="https://preview..."
                        className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] disabled:bg-[#FAF9F6]"
                      />
                      {activeTask.liveUrl && (
                        <a
                          href={activeTask.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-8 px-2.5 rounded-lg border border-[#E8E8E5] inline-flex items-center text-[#3157C8] hover:bg-[#FAF9F6]"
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
                        className="text-[#68738A] inline-flex items-center gap-1.5 mb-1"
                      >
                        <Video className="w-3.5 h-3.5 text-[#8B78D8]" aria-hidden="true" />
                        <span>Demo Video URL</span>
                      </label>
                      <input
                        id="task-vid-edit"
                        type="url"
                        value={taskVideoInput}
                        disabled={isAccountDeactivated}
                        onChange={(e) => {
                          setTaskVideoInput(e.target.value);
                          setTaskLinkError(null);
                        }}
                        placeholder="https://video-demo.example/..."
                        className="w-full h-8 px-2.5 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] disabled:bg-[#FAF9F6]"
                      />
                    </div>
                  )}

                  {taskLinkError && <p className="text-[11px] text-[#B54147] font-medium">{taskLinkError}</p>}

                  <button
                    type="submit"
                    disabled={isAccountDeactivated}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101C36] hover:bg-[#19284C] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save Task Links (Demo)</span>
                  </button>
                </form>
              </section>
            )}

            {/* Weekly Pack Deliverable & Submission Section */}
            <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#17233B]">
                    Week {activeWeekNum} Deliverable &amp; Submission Package
                  </h3>
                  <p className="font-support text-xs text-[#68738A] mt-0.5">
                    Attach required links and submit once mandatory Monday–Friday items are complete
                  </p>
                </div>
                <Video className="w-4 h-4 text-[#8B78D8] shrink-0" aria-hidden="true" />
              </div>

              {internCompletedCount < mandatoryTasks.length && (
                <div className="mt-4 rounded-lg bg-[#C58A36]/[0.08] border border-[#C58A36]/25 px-3 py-2.5 text-xs text-[#A87224] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#C58A36] shrink-0 mt-0.5" />
                  <span>
                    {mandatoryTasks.length - internCompletedCount} mandatory task
                    {mandatoryTasks.length - internCompletedCount === 1 ? '' : 's'} still unmarked.
                    Mark all mandatory tasks complete before submitting Week {activeWeekNum}.
                  </span>
                </div>
              )}

              {activeAdminSubmission && (
                <div className="mt-4 rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] px-3 py-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2 font-semibold text-[#17233B]">
                    <span>Submission Status ({activeAdminSubmission.version ?? 'v1.0'})</span>
                    <StatusText
                      label={activeAdminSubmission.status}
                      tone={PACK_SUB_TONE[activeAdminSubmission.status] ?? 'info'}
                      variant="inline"
                    />
                  </div>
                  {activeAdminSubmission.feedbackHistory[0] && (
                    <p className="text-[#68738A]">
                      Latest note: {activeAdminSubmission.feedbackHistory[0].comment}
                    </p>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmitWeeklyPack} noValidate className="mt-4 space-y-3">
                <div>
                  <label htmlFor="fri-github" className="block text-xs font-medium text-[#17233B] mb-1">
                    GitHub Repository URL {requireGithub ? '*' : '(Optional)'}
                  </label>
                  <input
                    id="fri-github"
                    type="url"
                    value={fridayGithub}
                    disabled={isAccountDeactivated}
                    onChange={(e) => {
                      setFridayGithub(e.target.value);
                      setFridayError(null);
                    }}
                    placeholder="https://github.com/..."
                    className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 disabled:bg-[#FAF9F6]"
                  />
                </div>

                <div>
                  <label htmlFor="fri-live" className="block text-xs font-medium text-[#17233B] mb-1">
                    Live Deployed Preview URL {requireLiveUrl ? '*' : '(Optional)'}
                  </label>
                  <input
                    id="fri-live"
                    type="url"
                    value={fridayLiveUrl}
                    disabled={isAccountDeactivated}
                    onChange={(e) => {
                      setFridayLiveUrl(e.target.value);
                      setFridayError(null);
                    }}
                    placeholder="https://preview-sample.vireleo.example/..."
                    className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 disabled:bg-[#FAF9F6]"
                  />
                </div>

                {(requireFridayDemo || fridayVideoUrl) && (
                  <div>
                    <label htmlFor="fri-video" className="block text-xs font-medium text-[#17233B] mb-1">
                      Friday Demo Video URL {requireFridayDemo ? '*' : '(Optional)'}
                    </label>
                    <input
                      id="fri-video"
                      type="url"
                      value={fridayVideoUrl}
                      disabled={isAccountDeactivated}
                      onChange={(e) => {
                        setFridayVideoUrl(e.target.value);
                        setFridayError(null);
                      }}
                      placeholder="https://video-demo.example/week-walkthrough"
                      className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 disabled:bg-[#FAF9F6]"
                    />
                  </div>
                )}

                {requireLinkedIn && (
                  <div>
                    <label
                      htmlFor="fri-linkedin"
                      className="text-xs font-medium text-[#17233B] mb-1 inline-flex items-center gap-1.5"
                    >
                      <Linkedin className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                      <span>LinkedIn Share Proof URL *</span>
                    </label>
                    <input
                      id="fri-linkedin"
                      type="url"
                      value={linkedInProofUrl}
                      disabled={isAccountDeactivated}
                      onChange={(e) => {
                        setLinkedInProofUrl(e.target.value);
                        setFridayError(null);
                      }}
                      placeholder="https://www.linkedin.com/posts/..."
                      className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 disabled:bg-[#FAF9F6]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="pack-notes" className="block text-xs font-medium text-[#17233B] mb-1">
                    Submission Notes (Optional)
                  </label>
                  <textarea
                    id="pack-notes"
                    rows={2}
                    value={packNotes}
                    disabled={isAccountDeactivated}
                    onChange={(e) => setPackNotes(e.target.value)}
                    placeholder="Summarize completed deliverables or revision fixes..."
                    className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 disabled:bg-[#FAF9F6]"
                  />
                </div>

                {fridayError && (
                  <p className="text-[11px] text-[#B54147] font-medium">{fridayError}</p>
                )}

                {fridayDemoPrepared && (
                  <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] px-3 py-2 text-xs text-[#17233B]">
                    Deliverable links staged in local demonstration storage.
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveFridayDemo}
                    disabled={isAccountDeactivated}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] disabled:opacity-50 disabled:cursor-not-allowed text-[#17233B] text-xs font-medium transition-colors cursor-pointer"
                  >
                    <PlaySquare className="w-3.5 h-3.5 text-[#8B78D8]" aria-hidden="true" />
                    <span>Stage Links</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isAccountDeactivated || isLockedSubmitted}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {activeAdminSubmission?.status === 'Needs Revision' ||
                      activeAdminSubmission?.status === 'Rejected'
                        ? `Resubmit Week ${activeWeekNum} Pack`
                        : isLockedSubmitted
                          ? `Status: ${activeAdminSubmission?.status}`
                          : `Submit Week ${activeWeekNum} Pack`}
                    </span>
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center">
          <p className="text-sm font-semibold text-[#17233B]">No tasks match these filters</p>
          <p className="font-support text-xs text-[#68738A] mt-1">
            Reset the day or requirement filter to inspect Monday–Friday tasks.
          </p>
        </section>
      )}
    </div>
  );
};

