export type PortalSectionId =
  | 'dashboard'
  | 'profile'
  | 'attendance'
  | 'daily-reports'
  | 'weekly-tasks'
  | 'submissions'
  | 'performance'
  | 'documents'
  | 'notifications'
  | 'learning-resources'
  | 'settings';

export interface NavItem {
  id: PortalSectionId;
  label: string;
  description: string;
}

export interface InternProfile {
  internId?: string;
  fullName: string;
  email: string;
  phone: string;
  university: string;
  location: string;
  roleTitle: string;
  cohortName: string;
  batchCode: string;
  department: string;
  mentorName: string;
  mentorRole: string;
  mentorAvatarUrl: string;
  avatarUrl: string;
  currentWeek: number;
  totalWeeks: number;
  startDate: string;
  endDate: string;
  workMode: string;
  accountStatus: 'Active Cohort Member' | 'Onboarding' | 'Completed' | 'Deactivated';
  githubUrl: string;
  linkedinUrl: string;
}

export interface WeeklyAttendancePoint {
  weekLabel: string;
  weekNumber: number;
  hoursLogged: number;
  targetHours: number;
  attendanceRate: number;
  daysPresent: number;
  daysScheduled: number;
}

export type AttendanceStatusLabel = 'Present' | 'Late' | 'Absent' | 'Leave' | 'Holiday';

export interface AttendanceRecord {
  id: string;
  date: string;
  isoDate: string;
  dayName: string;
  checkIn: string;
  checkOut: string;
  hoursLogged: number;
  mode: 'On-Site' | 'Remote' | 'Leave' | 'Holiday' | 'Absent';
  status: AttendanceStatusLabel;
  note: string;
}

export interface AttendanceCalendarDay {
  dayNumber: number;
  isoDate: string;
  weekdayIndex: number;
  status: AttendanceStatusLabel | 'Weekend' | 'Upcoming';
  hoursLogged?: number;
  note?: string;
}

export interface LeaveRequestDemo {
  id: string;
  startDate: string;
  endDate: string;
  leaveType: 'Academic Exam' | 'Medical' | 'Personal';
  reason: string;
  submittedLabel: string;
  status: 'Demo Pending Review' | 'Approved' | 'Rejected';
}

export interface AttendanceCorrectionDemo {
  id: string;
  targetDate: string;
  requestedCheckIn: string;
  requestedCheckOut: string;
  reason: string;
  submittedLabel: string;
  status: 'Demo Pending Review' | 'Approved' | 'Rejected';
}

export type DailyReportStatus =
  | 'Draft'
  | 'Submitted'
  | 'In Review'
  | 'Accepted'
  | 'Needs Revision'
  | 'Rejected';

export interface DailyReportVersionSnapshot {
  version: string;
  date: string;
  summary: string;
  reviewStatus?: DailyReportStatus;
  reviewerFeedback?: string;
}

export interface DailyReportItem {
  id: string;
  internId?: string;
  date: string;
  isoDate?: string;
  weekNumber: number;
  title: string;
  assignedTask: string;
  summary: string;
  workInProgress: string;
  skillsLearned: string[];
  deliverables: string[];
  blockers: string;
  nextSteps: string;
  githubUrl: string;
  liveUrl: string;
  evidenceNote: string;
  additionalNotes: string;
  reviewStatus: DailyReportStatus;
  reviewerFeedback?: string;
  version?: string;
  previousVersions?: DailyReportVersionSnapshot[];
}

export interface WeeklyTaskItem {
  id: string;
  packId?: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  title: string;
  track: string;
  weekNumber: number;
  dueDate: string;
  deadlineTime: string;
  requirementLevel: 'Mandatory' | 'Optional';
  priority: 'High' | 'Medium' | 'Low';
  status: 'In Progress' | 'In Review' | 'Completed' | 'Scheduled';
  internMarkedComplete: boolean;
  reviewerStatus: 'Pending Review' | 'Accepted' | 'Needs Revision' | 'Rejected' | 'Not Submitted';
  estimatedHours: number;
  description: string;
  githubUrl: string;
  liveUrl: string;
  videoRequired: boolean;
  videoUrl: string;
  linkedInRequired?: boolean;
  linkedInProofUrl?: string;
}

export interface SubmissionVersionHistory {
  version: string;
  submittedAt: string;
  notes: string;
  reviewerStatus: 'Accepted' | 'Needs Revision' | 'Rejected' | 'Under Review';
  reviewerComment: string;
}

export interface SubmissionItem {
  id: string;
  internId?: string;
  sourceReportId?: string;
  sourceWeeklyPackId?: string;
  sourceAdminSubmissionId?: string;
  title: string;
  submissionType: 'Daily Report' | 'Weekly Deliverable';
  category: string;
  submittedAt: string;
  weekNumber: number;
  version: string;
  status: 'Accepted' | 'Under Review' | 'Needs Revision' | 'Rejected';
  score: number | null;
  reviewer: string;
  feedback: string;
  githubUrl: string;
  liveUrl: string;
  fridayVideoUrl?: string;
  linkedInProofUrl?: string;
  history: SubmissionVersionHistory[];
}

export interface PerformanceCompetency {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  delta: string;
  summary: string;
}

export interface WeeklyScorePoint {
  weekLabel: string;
  score: number;
}

export interface ReviewerSuggestionItem {
  id: string;
  reviewer: string;
  date: string;
  focusArea: string;
  feedback: string;
  actionSuggestion: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  category: 'Report' | 'Task' | 'Attendance' | 'Review' | 'Document';
  targetSection: PortalSectionId;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  author: string;
  authorRole: string;
  publishedAt: string;
  priority: 'Important' | 'Cohort Update';
  excerpt: string;
  fullMessage: string;
}

export interface PortalDocumentItem {
  id: string;
  internId?: string;
  adminDocumentId?: string;
  title: string;
  category: 'Offer & Status' | 'Onboarding' | 'Policy' | 'Template' | 'Evaluation' | 'Certificate';
  updatedAt: string;
  fileType: string;
  fileSize: string;
  issuanceStatus: 'Issued' | 'Pending Issue' | 'Not Yet Issued' | 'Revoked';
  acknowledgement: 'Acknowledged' | 'Reference Only' | 'Action Required' | 'Pending Completion';
  summary: string;
  availabilityNote: string;
  verificationCode?: string;
  verificationStatus?: 'Active' | 'Suspended' | 'Not Applicable';
  history?: { timestamp: string; actor: string; status: string; note: string }[];
}

export type NotificationCategory =
  | 'Task assignments'
  | 'Report deadlines'
  | 'Review feedback'
  | 'Revision requests'
  | 'Weekly approvals'
  | 'Announcements'
  | 'Document availability';

export interface PortalNotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  category: NotificationCategory;
  read: boolean;
  targetSection: PortalSectionId;
}

export type LearningResourceCategory =
  | 'Tutorials'
  | 'Documentation'
  | 'Coding Guidelines'
  | 'Project Setup Guides';

export interface LearningResourceItem {
  id: string;
  title: string;
  category: LearningResourceCategory;
  track: 'Frontend Architecture' | 'Backend & APIs' | 'Engineering Process' | 'Career Readiness';
  format: 'Interactive Guide' | 'Reference Docs' | 'Style Standard' | 'Setup Walkthrough';
  duration: string;
  progressPercent: number;
  summary: string;
  guideHighlights: string[];
  referencePath: string;
}

