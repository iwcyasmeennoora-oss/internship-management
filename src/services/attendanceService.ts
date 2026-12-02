import {
  SAMPLE_ADMIN_ATTENDANCE,
  SAMPLE_ADMIN_ATTENDANCE_REQUESTS,
} from '../data/sampleAdminData';
import {
  SAMPLE_ATTENDANCE_RECORDS,
  SAMPLE_NOVEMBER_CALENDAR,
  SAMPLE_WEEKLY_ATTENDANCE,
} from '../data/samplePortalData';
import { AdminAttendanceEntry, AdminAttendanceRequest } from '../types/admin';
import {
  AttendanceCalendarDay,
  AttendanceCorrectionDemo,
  AttendanceRecord,
  LeaveRequestDemo,
  WeeklyAttendancePoint,
} from '../types/portal';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

export interface AttendanceSessionDemo {
  clockState: 'idle' | 'clocked-in' | 'clocked-out';
  workMode: 'On-Site' | 'Remote';
  clockInEpochMs: number | null;
  clockInLabel: string | null;
  clockOutLabel: string | null;
  lastDurationSeconds: number;
}

const DEFAULT_SESSION: AttendanceSessionDemo = {
  clockState: 'idle',
  workMode: 'On-Site',
  clockInEpochMs: null,
  clockInLabel: null,
  clockOutLabel: null,
  lastDurationSeconds: 0,
};

const INITIAL_INTERN_LEAVES: LeaveRequestDemo[] = [
  {
    id: 'lv-1',
    startDate: '2026-11-20',
    endDate: '2026-11-20',
    leaveType: 'Academic Exam',
    reason: 'University Systems Architecture midterm examination.',
    submittedLabel: 'Sample Record · Approved',
    status: 'Demo Pending Review',
  },
];

const SESSION_KEY = 'attendance_session';
const LEAVE_KEY = 'intern_leave_requests';
const CORRECTION_KEY = 'intern_correction_requests';
const ADMIN_REQUESTS_KEY = 'admin_attendance_requests';

export const attendanceService = {
  getSession(): AttendanceSessionDemo {
    return readDemoStorage<AttendanceSessionDemo>(SESSION_KEY, DEFAULT_SESSION);
  },

  saveSession(session: AttendanceSessionDemo): AttendanceSessionDemo {
    writeDemoStorage(SESSION_KEY, session);
    return session;
  },

  getInternRecords(): AttendanceRecord[] {
    return SAMPLE_ATTENDANCE_RECORDS;
  },

  getWeeklyAttendance(): WeeklyAttendancePoint[] {
    return SAMPLE_WEEKLY_ATTENDANCE;
  },

  getNovemberCalendar(): AttendanceCalendarDay[] {
    return SAMPLE_NOVEMBER_CALENDAR;
  },

  getLeaveRequests(): LeaveRequestDemo[] {
    return readDemoStorage<LeaveRequestDemo[]>(LEAVE_KEY, INITIAL_INTERN_LEAVES);
  },

  saveLeaveRequests(items: LeaveRequestDemo[]): LeaveRequestDemo[] {
    writeDemoStorage(LEAVE_KEY, items);
    return items;
  },

  getCorrectionRequests(): AttendanceCorrectionDemo[] {
    return readDemoStorage<AttendanceCorrectionDemo[]>(CORRECTION_KEY, []);
  },

  saveCorrectionRequests(items: AttendanceCorrectionDemo[]): AttendanceCorrectionDemo[] {
    writeDemoStorage(CORRECTION_KEY, items);
    return items;
  },

  getAdminAttendanceEntries(): AdminAttendanceEntry[] {
    return SAMPLE_ADMIN_ATTENDANCE;
  },

  getAdminRequests(): AdminAttendanceRequest[] {
    return readDemoStorage<AdminAttendanceRequest[]>(
      ADMIN_REQUESTS_KEY,
      SAMPLE_ADMIN_ATTENDANCE_REQUESTS
    );
  },

  saveAdminRequests(items: AdminAttendanceRequest[]): AdminAttendanceRequest[] {
    writeDemoStorage(ADMIN_REQUESTS_KEY, items);
    return items;
  },
};
