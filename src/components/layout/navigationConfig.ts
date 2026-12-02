import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Settings,
  UserCircle,
} from 'lucide-react';
import React from 'react';
import { NavItem, PortalSectionId } from '../../types/portal';

export interface SidebarNavConfig extends NavItem {
  icon: React.ComponentType<{ className?: string }>;
}

export const PORTAL_NAV_ITEMS: SidebarNavConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Overview of weekly progress, attendance, and priorities',
    icon: LayoutDashboard,
  },
  {
    id: 'profile',
    label: 'My Profile',
    description: 'Personal contact details, admin-controlled cohort info, and security UI',
    icon: UserCircle,
  },
  {
    id: 'attendance',
    label: 'Attendance',
    description: 'Clock in/out demo, monthly calendar, attendance logs, and requests',
    icon: CalendarCheck,
  },
  {
    id: 'daily-reports',
    label: 'Daily Reports',
    description: 'Engineering logs, deliverables, URLs, evidence, and review statuses',
    icon: FileText,
  },
  {
    id: 'weekly-tasks',
    label: 'Weekly Tasks',
    description: 'Monday–Friday sprint cards, progress tracking, and Friday demo',
    icon: CheckSquare,
  },
  {
    id: 'submissions',
    label: 'My Submissions',
    description: 'Versioned deliverables, reviewer feedback, and resubmission workflow',
    icon: FileCheck2,
  },
  {
    id: 'performance',
    label: 'Performance',
    description: '6-metric evaluation scores, charts, and mentor suggestions',
    icon: Award,
  },
  {
    id: 'documents',
    label: 'Documents',
    description: 'Offer letter, internship certificate status, and issued handbooks',
    icon: FolderOpen,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Task, deadline, feedback, and document availability alerts',
    icon: Bell,
  },
  {
    id: 'learning-resources',
    label: 'Learning Resources',
    description: 'Tutorials, documentation, coding guidelines, and setup guides',
    icon: BookOpen,
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Display preferences and Phase 2 portal scope overview',
    icon: Settings,
  },
];

export function getNavItemById(id: PortalSectionId): SidebarNavConfig {
  return PORTAL_NAV_ITEMS.find((item) => item.id === id) ?? PORTAL_NAV_ITEMS[0];
}
