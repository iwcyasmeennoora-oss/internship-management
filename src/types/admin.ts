export type WorkspaceMode = 'intern' | 'admin';

export type AdminSectionId =
  | 'admin-dashboard'
  | 'admin-interns'
  | 'admin-attendance'
  | 'admin-daily-reports'
  | 'admin-task-builder'
  | 'admin-weekly-submissions'
  | 'admin-trials'
  | 'admin-documents'
  | 'admin-performance'
  | 'admin-announcements'
  | 'admin-learning-resources'
  | 'admin-audit-logs'
  | 'admin-settings';

export type AdminDepartment =
  | 'Platform & Product Systems'
  | 'Frontend Engineering'
  | 'Data & Analytics'
  | 'Quality & Reliability';

export interface AdminInternRecord {
  id: string;
  name: string;
  email: string;
  department: AdminDepartment;
  batch: string;
  supervisor: string;
  startDate: string;
  endDate: string;
  accountStatus: 'Active' | 'Deactivated';
  internshipStatus: 'In Trial' | 'Active' | 'Completed';
  trialStatus: 'Approved' | 'Pending Review' | 'Not Approved';
  attendanceRate: number;
  overallScore: number;
}

export interface AdminAttendanceEntry {
  id: string;
  internId: string;
  internName: string;
  department: AdminDepartment;
  batch: string;
  date: string;
  checkIn: string;
  checkOut: string;
  hours: number;
  mode: 'On-Site' | 'Remote' | 'Leave' | 'Holiday';
  status: 'Present' | 'Late' | 'Absent' | 'Leave' | 'Holiday';
}

export interface AdminAttendanceRequest {
  id: string;
  internId?: string;
  requestType: 'Leave' | 'Correction';
  internName: string;
  department: AdminDepartment;
  batch: string;
  targetDate: string;
  detail: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminReason?: string;
}

export interface AdminDailyReportReviewItem {
  id: string;
  internId?: string;
  reportId?: string;
  version?: string;
  internName: string;
  department: AdminDepartment;
  batch: string;
  reportDate: string;
  assignedTask: string;
  workCompleted: string;
  skillsLearned: string[];
  blockers: string;
  githubUrl: string;
  liveUrl: string;
  evidenceSummary: string;
  previousVersions: {
    version: string;
    date: string;
    note: string;
    status?: string;
    reviewerFeedback?: string;
  }[];
  status: 'Pending Review' | 'Accepted' | 'Needs Revision' | 'Rejected';
  reviewerFeedback: string;
}

export interface AdminTaskPack {
  id: string;
  title: string;
  description: string;
  department: AdminDepartment | 'All Departments';
  batch: string;
  selectedInterns: string[];
  selectedInternIds?: string[];
  weekNumber: number;
  startDate: string;
  endDate: string;
  dailyInstructions: {
    day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
    instruction: string;
    deadline: string;
    mandatory: boolean;
  }[];
  requireGithub: boolean;
  requireLiveUrl: boolean;
  requireFridayDemo: boolean;
  requireLinkedIn: boolean;
  rubric: string;
  published?: boolean;
  publishedLabel: string;
}

export interface AdminWeeklySubmissionItem {
  id: string;
  internId?: string;
  packId?: string;
  internSubmissionId?: string;
  version?: string;
  internName: string;
  department: AdminDepartment;
  batch: string;
  weekNumber: number;
  submittedAt: string;
  checklist: {
    day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
    taskTitle: string;
    mandatory: boolean;
    completed: boolean;
    approved: boolean;
  }[];
  githubRequired?: boolean;
  githubUrl: string;
  liveRequired?: boolean;
  liveUrl: string;
  fridayDemoRequired?: boolean;
  fridayVideoUrl: string;
  linkedInRequired: boolean;
  linkedInProofUrl: string;
  status: 'Pending Review' | 'Accepted' | 'Needs Revision' | 'Rejected';
  feedbackHistory: {
    version?: string;
    date: string;
    reviewer: string;
    status: string;
    comment: string;
  }[];
}

export interface AdminTrialRecord {
  id: string;
  internId: string;
  internName: string;
  department: AdminDepartment;
  batch: string;
  supervisor: string;
  trialStartDate: string;
  trialEndDate: string;
  evaluationStatus: 'Awaiting Decision' | 'Approved' | 'Not Approved';
  attendanceRate: number;
  tasksCompleted: string;
  reviewerComments: string;
}

export interface AdminDocumentRecord {
  id: string;
  internId: string;
  internName: string;
  department: AdminDepartment;
  batch: string;
  documentType: 'Offer Letter' | 'Internship Certificate';
  issueDate: string;
  status: 'Issued' | 'Pending Issue' | 'Revoked';
  trialApproved: boolean;
  verificationCode: string;
  verificationStatus: 'Active' | 'Suspended' | 'Not Applicable';
  history?: { timestamp: string; actor: string; status: string; note: string }[];
}

export interface AdminInternPerformanceRow {
  id: string;
  internId?: string;
  internName: string;
  department: AdminDepartment;
  batch: string;
  attendanceTrend: number;
  taskCompletion: number;
  punctuality: number;
  submissionQuality: number;
  technicalQuality: number;
  communication: number;
  consistency: number;
  overallScore: number;
}

export interface AdminAnnouncementRecord {
  id: string;
  title: string;
  audienceType: 'All Interns' | 'Department' | 'Batch' | 'Selected Interns';
  audienceTarget: string;
  publishDate: string;
  expiryDate: string;
  message: string;
  author: string;
  authorRole?: string;
  priority?: 'Important' | 'Cohort Update';
}

export interface AdminLearningResourceRecord {
  id: string;
  title: string;
  category: 'Tutorials' | 'Documentation' | 'Coding Guidelines' | 'Project Setup Guides';
  department: AdminDepartment | 'All Departments';
  url: string;
  summary: string;
  updatedAt: string;
  track?: 'Frontend Architecture' | 'Backend & APIs' | 'Engineering Process' | 'Career Readiness';
  format?: 'Interactive Guide' | 'Reference Docs' | 'Style Standard' | 'Setup Walkthrough';
  duration?: string;
  guideHighlights?: string[];
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  relatedRecord: string;
  timestamp: string;
  description: string;
  previousValue: string;
  updatedValue: string;
}

