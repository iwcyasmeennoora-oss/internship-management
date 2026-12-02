import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, LogIn, LogOut, Send } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { attendanceService } from '../../services/attendanceService';
import {
  AttendanceCalendarDay,
  AttendanceStatusLabel,
  LeaveRequestDemo,
} from '../../types/portal';
import { isDateRangeValid } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface AttendanceViewProps {
  onNavigateDashboard: () => void;
}

type AttendanceFilter = 'All' | AttendanceStatusLabel;

const STATUS_TONE: Record<AttendanceStatusLabel, StatusTone> = {
  Present: 'success',
  Late: 'warning',
  Absent: 'danger',
  Leave: 'info',
  Holiday: 'neutral',
};

const CALENDAR_CELL_STYLE: Record<AttendanceCalendarDay['status'], string> = {
  Present: 'bg-[#168568]/[0.07] border-[#168568]/22 text-[#168568]',
  Late: 'bg-[#C58A36]/[0.08] border-[#C58A36]/25 text-[#A87224]',
  Absent: 'bg-[#C44F55]/[0.07] border-[#C44F55]/22 text-[#B54147]',
  Leave: 'bg-[#3157C8]/[0.07] border-[#3157C8]/22 text-[#3157C8]',
  Holiday: 'bg-[#F5F4F0] border-[#E8E8E5] text-[#4D5870]',
  Weekend: 'bg-[#FAF9F6] border-[#EFEFE9] text-[#8E96A8]',
  Upcoming: 'bg-white border-[#E8E8E5] text-[#17233B]',
};

function formatDurationSeconds(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({ onNavigateDashboard }) => {
  const {
    isAccountDeactivated,
    attendanceSession,
    clockIn,
    clockOut,
    setAttendanceWorkMode,
    leaveRequests,
    submitLeaveRequest,
    correctionRequests,
    submitCorrectionRequest,
    showToast,
  } = usePortalState();

  const records = useMemo(() => attendanceService.getInternRecords(), []);
  const novemberCalendar = useMemo(() => attendanceService.getNovemberCalendar(), []);

  const [filter, setFilter] = useState<AttendanceFilter>('All');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => {
    if (attendanceSession.clockState === 'clocked-in' && attendanceSession.clockInEpochMs) {
      return Math.max(0, Math.floor((Date.now() - attendanceSession.clockInEpochMs) / 1000));
    }
    return attendanceSession.lastDurationSeconds;
  });

  // Calendar Selection
  const [selectedDay, setSelectedDay] = useState<AttendanceCalendarDay>(
    novemberCalendar.find((d) => d.dayNumber === 30) ?? novemberCalendar[0]
  );

  // Leave & Correction Request Form State
  const [activeRequestTab, setActiveRequestTab] = useState<'leave' | 'correction'>('leave');
  const [leaveStart, setLeaveStart] = useState('2026-12-09');
  const [leaveEnd, setLeaveEnd] = useState('2026-12-09');
  const [leaveType, setLeaveType] = useState<LeaveRequestDemo['leaveType']>('Academic Exam');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);

  const [correctionDate, setCorrectionDate] = useState('2026-11-12');
  const [correctionIn, setCorrectionIn] = useState('09:00');
  const [correctionOut, setCorrectionOut] = useState('17:15');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionError, setCorrectionError] = useState<string | null>(null);
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);

  useEffect(() => {
    if (attendanceSession.clockState !== 'clocked-in' || !attendanceSession.clockInEpochMs) {
      setElapsedSeconds(attendanceSession.lastDurationSeconds);
      return;
    }

    const updateTimer = () => {
      if (!attendanceSession.clockInEpochMs) return;
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - attendanceSession.clockInEpochMs) / 1000))
      );
    };
    updateTimer();
    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [
    attendanceSession.clockState,
    attendanceSession.clockInEpochMs,
    attendanceSession.lastDurationSeconds,
  ]);

  const handleClockIn = () => {
    if (attendanceSession.clockState === 'clocked-in') return;
    clockIn(attendanceSession.workMode);
    showToast('success', `Clocked in (${attendanceSession.workMode}) in local demo session.`);
  };

  const handleClockOut = () => {
    if (attendanceSession.clockState !== 'clocked-in') return;
    clockOut();
    showToast('info', 'Demo attendance session closed and logged locally.');
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (leaveSubmitting) return;

    if (!isDateRangeValid(leaveStart, leaveEnd)) {
      const msg = 'Leave End Date must be on or after Start Date.';
      setLeaveError(msg);
      showToast('error', msg);
      return;
    }
    if (leaveReason.trim().length < 10) {
      const msg = 'Please enter a descriptive reason (at least 10 characters).';
      setLeaveError(msg);
      showToast('error', msg);
      return;
    }
    const duplicateOverlap = leaveRequests.some(
      (req) => leaveStart <= req.endDate && leaveEnd >= req.startDate
    );
    if (duplicateOverlap) {
      const msg = 'A leave request already exists overlapping those dates.';
      setLeaveError(msg);
      showToast('error', msg);
      return;
    }

    setLeaveSubmitting(true);
    setLeaveError(null);
    submitLeaveRequest({
      startDate: leaveStart,
      endDate: leaveEnd,
      leaveType,
      reason: leaveReason.trim(),
    });
    setLeaveReason('');
    showToast('success', 'Leave request queued in demo state and forwarded to Admin Attendance.');
    window.setTimeout(() => setLeaveSubmitting(false), 350);
  };

  const handleCorrectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (correctionSubmitting) return;

    if (!correctionDate) {
      const msg = 'Select an attendance date for the correction.';
      setCorrectionError(msg);
      showToast('error', msg);
      return;
    }
    if (!correctionIn || !correctionOut || correctionIn >= correctionOut) {
      const msg = 'Requested Check-Out time must be after Check-In time.';
      setCorrectionError(msg);
      showToast('error', msg);
      return;
    }
    if (correctionReason.trim().length < 10) {
      const msg = 'Please provide a written correction reason (at least 10 characters).';
      setCorrectionError(msg);
      showToast('error', msg);
      return;
    }
    const duplicateDate = correctionRequests.some(
      (req) => req.targetDate === correctionDate
    );
    if (duplicateDate) {
      const msg = `A correction request for ${correctionDate} is already queued in this session.`;
      setCorrectionError(msg);
      showToast('error', msg);
      return;
    }

    setCorrectionSubmitting(true);
    setCorrectionError(null);
    submitCorrectionRequest({
      targetDate: correctionDate,
      requestedCheckIn: correctionIn,
      requestedCheckOut: correctionOut,
      reason: correctionReason.trim(),
    });
    setCorrectionReason('');
    showToast(
      'success',
      'Attendance correction queued in demo state and synced to Admin Attendance.'
    );
    window.setTimeout(() => setCorrectionSubmitting(false), 350);
  };

  const filteredRecords = useMemo(() => {
    if (filter === 'All') return records;
    return records.filter((rec) => rec.status === filter);
  }, [filter, records]);

  const monthCounts = useMemo(() => {
    const counts: Record<AttendanceStatusLabel, number> = {
      Present: 0,
      Late: 0,
      Absent: 0,
      Leave: 0,
      Holiday: 0,
    };
    novemberCalendar.forEach((day) => {
      if (day.status in counts) {
        counts[day.status as AttendanceStatusLabel] += 1;
      }
    });
    return counts;
  }, [novemberCalendar]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        subtitle="Daily clock-in demonstration, monthly calendar, attendance logs, leave, and correction forms."
        breadcrumbSection="Attendance"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Clock-in/out timers, leave requests, and attendance corrections persist only in local browser demonstration storage and sync with the Admin Demo workspace (not official company records)." />

      {/* Top Row: Clock In/Out Interface & Monthly Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#17233B]">
                  Today&apos;s Attendance Session (Demo)
                </h2>
                <p className="font-support text-xs text-[#68738A] mt-0.5 tabular-nums">
                  Dec 01, 2026 · Core hours 09:00 AM – 05:00 PM
                </p>
              </div>
              <StatusText
                label={
                  attendanceSession.clockState === 'clocked-in'
                    ? 'Clocked In'
                    : attendanceSession.clockState === 'clocked-out'
                      ? 'Session Complete'
                      : 'Not Clocked In'
                }
                tone={
                  attendanceSession.clockState === 'clocked-in'
                    ? 'success'
                    : attendanceSession.clockState === 'clocked-out'
                      ? 'info'
                      : 'neutral'
                }
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 bg-[#FAF9F6] rounded-lg p-4 border border-[#E8E8E5]">
              <div>
                <span className="text-xs text-[#68738A]">Today&apos;s Working Duration</span>
                <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#17233B]">
                  {formatDurationSeconds(elapsedSeconds)}
                </div>
              </div>
              <div className="text-right text-xs text-[#68738A] font-mono tabular-nums space-y-1">
                <div>Check-In: {attendanceSession.clockInLabel ?? '—'}</div>
                <div>Check-Out: {attendanceSession.clockOutLabel ?? '—'}</div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#68738A]">Session Mode</span>
              <div className="inline-flex items-center p-1 bg-[#F5F4F0] rounded-lg border border-[#E8E8E5]">
                {(['On-Site', 'Remote'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={isAccountDeactivated || attendanceSession.clockState === 'clocked-in'}
                    onClick={() => setAttendanceWorkMode(mode)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                      attendanceSession.workMode === mode
                        ? 'bg-white text-[#17233B] shadow-xs'
                        : 'text-[#68738A] hover:text-[#17233B]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#EFEFE9] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleClockIn}
              disabled={isAccountDeactivated || attendanceSession.clockState === 'clocked-in'}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:bg-[#E8E8E5] disabled:text-[#68738A] text-white text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>
                {attendanceSession.clockState === 'clocked-out'
                  ? 'Start New Demo Session'
                  : 'Clock In (Demo)'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleClockOut}
              disabled={isAccountDeactivated || attendanceSession.clockState !== 'clocked-in'}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#101C36] hover:bg-[#19284C] disabled:bg-[#F5F4F0] disabled:text-[#8E96A8] text-white text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Clock Out (Demo)</span>
            </button>
          </div>
        </section>

        {/* Monthly Attendance Summary */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#17233B]">
                Monthly Attendance Summary — November 2026
              </h2>
              <p className="font-support text-xs text-[#68738A] mt-0.5 tabular-nums">
                18 working days scheduled · 145.2 total sample hours logged
              </p>
            </div>
            <div className="text-right tabular-nums">
              <span className="text-xl font-semibold font-mono text-[#17233B]">94.4%</span>
              <div className="text-[11px] text-[#68738A]">Monthly Rate</div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(
              [
                { label: 'Present', count: monthCounts.Present, tone: 'success' as StatusTone },
                { label: 'Late', count: monthCounts.Late, tone: 'warning' as StatusTone },
                { label: 'Absent', count: monthCounts.Absent, tone: 'danger' as StatusTone },
                { label: 'Leave', count: monthCounts.Leave, tone: 'info' as StatusTone },
                { label: 'Holiday', count: monthCounts.Holiday, tone: 'neutral' as StatusTone },
              ]
            ).map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3.5"
              >
                <StatusText label={stat.label} tone={stat.tone} variant="inline" />
                <div className="mt-2 text-xl font-semibold font-mono tabular-nums text-[#17233B]">
                  {stat.count}
                </div>
                <div className="text-[11px] text-[#68738A]">days</div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#68738A]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
              <span>Average daily duration: 8.1 hrs on present days</span>
            </span>
            <span>All metrics reflect demonstration records</span>
          </div>
        </section>
      </div>

      {/* Middle Row: Attendance Calendar + Leave / Correction Forms */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Attendance Calendar */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#3157C8]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#17233B]">
                Attendance Calendar · November 2026
              </h2>
            </div>
            <span className="text-xs text-[#68738A]">Select a day to view status details</span>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-[11px] font-semibold text-[#68738A] py-1">
                {d}
              </div>
            ))}

            {novemberCalendar.map((day) => {
              const isSelected = selectedDay.isoDate === day.isoDate;
              return (
                <button
                  key={day.isoDate}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`min-w-0 p-1.5 sm:p-2 rounded-lg border text-left transition-all cursor-pointer min-h-[48px] sm:min-h-[54px] flex flex-col justify-between ${
                    CALENDAR_CELL_STYLE[day.status]
                  } ${isSelected ? 'ring-2 ring-[#3157C8]' : ''}`}
                >
                  <span className="text-xs font-mono font-semibold tabular-nums">
                    {day.dayNumber}
                  </span>
                  <span className="text-[10px] font-medium truncate">
                    {day.status === 'Weekend' ? '—' : day.status}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-mono font-semibold text-[#17233B] tabular-nums">{selectedDay.isoDate}</span>
              <span className="text-[#E8E8E5] mx-2" aria-hidden="true">|</span>
              <span className="text-[#68738A]">{selectedDay.note ?? selectedDay.status}</span>
            </div>
            <div className="font-mono tabular-nums font-medium text-[#17233B]">
              {selectedDay.hoursLogged !== undefined
                ? `${selectedDay.hoursLogged.toFixed(1)} hrs`
                : selectedDay.status}
            </div>
          </div>
        </section>

        {/* Leave Request & Attendance Correction Forms */}
        <section className="xl:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
            <h2 className="font-display text-base font-semibold text-[#17233B]">Requests (Demo)</h2>
            <div className="inline-flex items-center p-1 bg-[#F5F4F0] rounded-lg border border-[#E8E8E5]">
              <button
                type="button"
                onClick={() => setActiveRequestTab('leave')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  activeRequestTab === 'leave'
                    ? 'bg-white text-[#17233B] shadow-xs'
                    : 'text-[#68738A] hover:text-[#17233B]'
                }`}
              >
                Leave Request
              </button>
              <button
                type="button"
                onClick={() => setActiveRequestTab('correction')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  activeRequestTab === 'correction'
                    ? 'bg-white text-[#17233B] shadow-xs'
                    : 'text-[#68738A] hover:text-[#17233B]'
                }`}
              >
                Correction
              </button>
            </div>
          </div>

          {activeRequestTab === 'leave' ? (
            <div className="mt-4 space-y-4">
              <form onSubmit={handleLeaveSubmit} noValidate className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="leave-start" className="block text-xs font-medium text-[#17233B] mb-1">
                      Start Date
                    </label>
                    <input
                      id="leave-start"
                      type="date"
                      value={leaveStart}
                      onChange={(e) => {
                        setLeaveStart(e.target.value);
                        setLeaveError(null);
                      }}
                      className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                    />
                  </div>
                  <div>
                    <label htmlFor="leave-end" className="block text-xs font-medium text-[#17233B] mb-1">
                      End Date
                    </label>
                    <input
                      id="leave-end"
                      type="date"
                      value={leaveEnd}
                      onChange={(e) => {
                        setLeaveEnd(e.target.value);
                        setLeaveError(null);
                      }}
                      className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="leave-type" className="block text-xs font-medium text-[#17233B] mb-1">
                    Leave Category
                  </label>
                  <select
                    id="leave-type"
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveRequestDemo['leaveType'])}
                    className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                  >
                    <option value="Academic Exam">Academic Exam</option>
                    <option value="Medical">Medical</option>
                    <option value="Personal">Personal</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="leave-reason" className="block text-xs font-medium text-[#17233B] mb-1">
                    Reason (min. 10 characters) *
                  </label>
                  <textarea
                    id="leave-reason"
                    rows={2}
                    value={leaveReason}
                    onChange={(e) => {
                      setLeaveReason(e.target.value);
                      setLeaveError(null);
                    }}
                    placeholder="Briefly explain leave dates for mentor review..."
                    className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                  />
                </div>

                {leaveError && (
                  <p className="text-[11px] text-[#B54147] font-medium">{leaveError}</p>
                )}

                <button
                  type="submit"
                  disabled={leaveSubmitting || isAccountDeactivated}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Preview Leave Request (Demo Only)</span>
                </button>
              </form>

              <div className="pt-3 border-t border-[#EFEFE9] space-y-2">
                <p className="text-xs font-semibold text-[#68738A]">Demo Leave Queue</p>
                {leaveRequests.map((req) => (
                  <div key={req.id} className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3 text-xs">
                    <div className="flex justify-between font-medium text-[#17233B] tabular-nums">
                      <span>
                        {req.leaveType} · {req.startDate}
                        {req.endDate !== req.startDate ? ` → ${req.endDate}` : ''}
                      </span>
                      <span
                        className={
                          req.status === 'Approved'
                            ? 'text-[#168568]'
                            : req.status === 'Rejected'
                              ? 'text-[#B54147]'
                              : 'text-[#3157C8]'
                        }
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-[#4D5870] mt-1">{req.reason}</p>
                    <p className="text-[11px] text-[#68738A] mt-1">{req.submittedLabel}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <form onSubmit={handleCorrectionSubmit} noValidate className="space-y-3">
                <div>
                  <label htmlFor="corr-date" className="block text-xs font-medium text-[#17233B] mb-1">
                    Attendance Date
                  </label>
                  <input
                    id="corr-date"
                    type="date"
                    value={correctionDate}
                    onChange={(e) => {
                      setCorrectionDate(e.target.value);
                      setCorrectionError(null);
                    }}
                    className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="corr-in" className="block text-xs font-medium text-[#17233B] mb-1">
                      Requested Check-In
                    </label>
                    <input
                      id="corr-in"
                      type="time"
                      value={correctionIn}
                      onChange={(e) => {
                        setCorrectionIn(e.target.value);
                        setCorrectionError(null);
                      }}
                      className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                    />
                  </div>
                  <div>
                    <label htmlFor="corr-out" className="block text-xs font-medium text-[#17233B] mb-1">
                      Requested Check-Out
                    </label>
                    <input
                      id="corr-out"
                      type="time"
                      value={correctionOut}
                      onChange={(e) => {
                        setCorrectionOut(e.target.value);
                        setCorrectionError(null);
                      }}
                      className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="corr-reason" className="block text-xs font-medium text-[#17233B] mb-1">
                    Correction Reason (min. 10 characters) *
                  </label>
                  <textarea
                    id="corr-reason"
                    rows={2}
                    value={correctionReason}
                    onChange={(e) => {
                      setCorrectionReason(e.target.value);
                      setCorrectionError(null);
                    }}
                    placeholder="Explain missed badge-in or time adjustment..."
                    className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                  />
                </div>

                {correctionError && (
                  <p className="text-[11px] text-[#B54147] font-medium">{correctionError}</p>
                )}

                <button
                  type="submit"
                  disabled={correctionSubmitting || isAccountDeactivated}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-[#8B78D8] hover:bg-[#7764C6] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Preview Correction Request (Demo Only)</span>
                </button>
              </form>

              <div className="pt-3 border-t border-[#EFEFE9] space-y-2">
                <p className="text-xs font-semibold text-[#68738A]">Demo Correction Queue</p>
                {correctionRequests.length > 0 ? (
                  correctionRequests.map((req) => (
                    <div key={req.id} className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3 text-xs">
                      <div className="flex justify-between font-medium text-[#17233B] tabular-nums">
                        <span>
                          {req.targetDate} ({req.requestedCheckIn}–{req.requestedCheckOut})
                        </span>
                        <span
                          className={
                            req.status === 'Approved'
                              ? 'text-[#168568]'
                              : req.status === 'Rejected'
                                ? 'text-[#B54147]'
                                : 'text-[#8B78D8]'
                          }
                        >
                          {req.status}
                        </span>
                      </div>
                      <p className="text-[#4D5870] mt-1">{req.reason}</p>
                      <p className="text-[11px] text-[#68738A] mt-1">{req.submittedLabel}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#68738A]">
                    No correction requests queued in this session.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Attendance History Table */}
      <section className="bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEFE9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#17233B]">Attendance History Table</h2>
            <p className="font-support text-xs text-[#68738A] mt-0.5 tabular-nums">
              Showing {filteredRecords.length} of {records.length} sample entries
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center p-1 bg-[#F5F4F0] rounded-lg border border-[#E8E8E5] self-start">
            {(['All', 'Present', 'Late', 'Absent', 'Leave', 'Holiday'] as AttendanceFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white text-[#17233B] shadow-xs'
                    : 'text-[#68738A] hover:text-[#17233B]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredRecords.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Check-In</th>
                  <th className="py-3 px-4">Check-Out</th>
                  <th className="py-3 px-4 text-right">Hours</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5">Session Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFE9] text-sm">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3 px-5 whitespace-nowrap">
                      <div className="font-mono font-medium text-[#17233B] text-xs tabular-nums">{rec.date}</div>
                      <div className="text-xs text-[#68738A]">{rec.dayName}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#68738A] whitespace-nowrap">{rec.mode}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#17233B] whitespace-nowrap">
                      {rec.checkIn}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#17233B] whitespace-nowrap">
                      {rec.checkOut}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-[#17233B] font-medium whitespace-nowrap">
                      {rec.hoursLogged.toFixed(1)}h
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusText label={rec.status} tone={STATUS_TONE[rec.status]} variant="inline" />
                    </td>
                    <td className="py-3 px-5 text-xs text-[#68738A] min-w-[220px]">
                      {rec.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#17233B]">No attendance logs match this filter</p>
            <p className="font-support text-xs text-[#68738A] mt-1">
              Switch back to &ldquo;All&rdquo; to inspect all sample attendance records.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
