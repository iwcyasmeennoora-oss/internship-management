import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FileCheck,
  FileSpreadsheet,
  FolderCog,
  LayoutDashboard,
  Megaphone,
  ScrollText,
  Settings,
  UserCheck,
  Users,
} from 'lucide-react';
import React from 'react';
import { AdminSectionId } from '../../types/admin';

export interface AdminNavConfig {
  id: AdminSectionId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_NAV_ITEMS: AdminNavConfig[] = [
  {
    id: 'admin-dashboard',
    label: 'Admin Dashboard',
    description: 'Cohort overview, today attendance summary, pending reviews, and alerts',
    icon: LayoutDashboard,
  },
  {
    id: 'admin-interns',
    label: 'Intern Management',
    description: 'Intern directory, onboarding, department/batch assignment, and status',
    icon: Users,
  },
  {
    id: 'admin-attendance',
    label: 'Attendance Management',
    description: 'Daily and monthly records, leave/correction approvals, and export',
    icon: CalendarClock,
  },
  {
    id: 'admin-daily-reports',
    label: 'Daily Report Reviews',
    description: 'Pending engineering report queue, evidence, and feedback decisions',
    icon: FileCheck,
  },
  {
    id: 'admin-task-builder',
    label: 'Weekly Task Builder',
    description: 'Build, preview, and publish weekly Monday–Friday task packs',
    icon: FileSpreadsheet,
  },
  {
    id: 'admin-weekly-submissions',
    label: 'Weekly Submission Reviews',
    description: 'Verify weekly checklists, repo/live/video links, and approve packs',
    icon: ClipboardCheck,
  },
  {
    id: 'admin-trials',
    label: 'Trial Management',
    description: 'Evaluate trial interns and approve eligibility for offer letters',
    icon: UserCheck,
  },
  {
    id: 'admin-documents',
    label: 'Documents Management',
    description: 'Issue or revoke offer letters, certificates, and public verification',
    icon: FolderCog,
  },
  {
    id: 'admin-performance',
    label: 'Performance Analytics',
    description: 'Intern, department, and batch analytics with CSV demo export',
    icon: BarChart3,
  },
  {
    id: 'admin-announcements',
    label: 'Announcements',
    description: 'Publish targeted cohort, department, batch, or individual notices',
    icon: Megaphone,
  },
  {
    id: 'admin-learning-resources',
    label: 'Learning Resources',
    description: 'Manage tutorials, documentation, coding standards, and setup guides',
    icon: BookOpen,
  },
  {
    id: 'admin-audit-logs',
    label: 'Audit Logs',
    description: 'Chronological administrative actions with previous and updated values',
    icon: ScrollText,
  },
  {
    id: 'admin-settings',
    label: 'Settings',
    description: 'Organization details, departments, batches, attendance rules, and templates',
    icon: Settings,
  },
];

export function getAdminNavItemById(id: AdminSectionId): AdminNavConfig {
  return ADMIN_NAV_ITEMS.find((item) => item.id === id) ?? ADMIN_NAV_ITEMS[0];
}
