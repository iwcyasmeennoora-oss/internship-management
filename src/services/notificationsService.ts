import {
  SAMPLE_ADMIN_ANNOUNCEMENTS,
  SAMPLE_ADMIN_RESOURCES,
} from '../data/sampleAdminData';
import {
  SAMPLE_ANNOUNCEMENTS,
  SAMPLE_LEARNING_RESOURCES,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_RECENT_ACTIVITIES,
} from '../data/samplePortalData';
import { AdminAnnouncementRecord, AdminLearningResourceRecord } from '../types/admin';
import {
  ActivityEvent,
  AnnouncementItem,
  LearningResourceItem,
  PortalNotificationItem,
} from '../types/portal';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

export interface AdminSettingsState {
  orgName: string;
  orgDomain: string;
  orgTimezone: string;
  departments: string[];
  batches: string[];
  lateThresholdMins: number;
  coreStart: string;
  coreEnd: string;
  holidays: string[];
  notifyLate: boolean;
  notifyTrialDue: boolean;
  notifyDailyDigest: boolean;
  offerTemplateTitle: string;
  certTemplateTitle: string;
}

export const DEFAULT_ADMIN_SETTINGS: AdminSettingsState = {
  orgName: 'VIRELEO Technology Labs',
  orgDomain: 'vireleo.example',
  orgTimezone: 'America/Los_Angeles (PT)',
  departments: [
    'Platform & Product Systems',
    'Frontend Engineering',
    'Data & Analytics',
    'Quality & Reliability',
  ],
  batches: [
    'BATCH-F26-ENG-04',
    'BATCH-F26-DATA-02',
    'BATCH-F26-QA-01',
    'BATCH-S26-ENG-03',
  ],
  lateThresholdMins: 15,
  coreStart: '09:00',
  coreEnd: '17:00',
  holidays: [
    '2026-11-11 · Veterans Day',
    '2026-11-26 · Studio Thanksgiving Holiday',
    '2026-12-25 · Winter Studio Break',
  ],
  notifyLate: true,
  notifyTrialDue: true,
  notifyDailyDigest: false,
  offerTemplateTitle: 'VIRELEO Official Internship Offer Letter — Cohort Standard v2.4',
  certTemplateTitle: 'VIRELEO Verified Completion Certificate — 12-Week Program',
};

const NOTIFICATIONS_KEY = 'intern_notifications';
const ACTIVITIES_KEY = 'intern_activities';
const RESOURCE_PROGRESS_KEY = 'intern_resource_progress';
const ADMIN_ANNOUNCEMENTS_KEY = 'admin_announcements';
const ADMIN_RESOURCES_KEY = 'admin_learning_resources';
const ADMIN_SETTINGS_KEY = 'admin_settings';

export const DEFAULT_RESOURCE_PROGRESS: Record<string, number> = {
  'a-res-1': 100,
  'a-res-2': 80,
  'a-res-3': 100,
  'a-res-4': 100,
  'a-res-5': 45,
  'a-res-6': 60,
};

export const notificationsService = {
  getNotifications(): PortalNotificationItem[] {
    return readDemoStorage<PortalNotificationItem[]>(NOTIFICATIONS_KEY, SAMPLE_NOTIFICATIONS);
  },

  saveNotifications(items: PortalNotificationItem[]): PortalNotificationItem[] {
    writeDemoStorage(NOTIFICATIONS_KEY, items);
    return items;
  },

  getActivities(): ActivityEvent[] {
    return readDemoStorage<ActivityEvent[]>(ACTIVITIES_KEY, SAMPLE_RECENT_ACTIVITIES);
  },

  saveActivities(items: ActivityEvent[]): ActivityEvent[] {
    writeDemoStorage(ACTIVITIES_KEY, items);
    return items;
  },

  getBaseInternAnnouncements(): AnnouncementItem[] {
    return SAMPLE_ANNOUNCEMENTS;
  },

  getInternResources(): LearningResourceItem[] {
    return SAMPLE_LEARNING_RESOURCES;
  },

  getResourceProgress(): Record<string, number> {
    return readDemoStorage<Record<string, number>>(
      RESOURCE_PROGRESS_KEY,
      DEFAULT_RESOURCE_PROGRESS
    );
  },

  saveResourceProgress(progress: Record<string, number>): Record<string, number> {
    writeDemoStorage(RESOURCE_PROGRESS_KEY, progress);
    return progress;
  },

  getAdminAnnouncements(): AdminAnnouncementRecord[] {
    return readDemoStorage<AdminAnnouncementRecord[]>(
      ADMIN_ANNOUNCEMENTS_KEY,
      SAMPLE_ADMIN_ANNOUNCEMENTS
    );
  },

  saveAdminAnnouncements(items: AdminAnnouncementRecord[]): AdminAnnouncementRecord[] {
    writeDemoStorage(ADMIN_ANNOUNCEMENTS_KEY, items);
    return items;
  },

  getAdminResources(): AdminLearningResourceRecord[] {
    return readDemoStorage<AdminLearningResourceRecord[]>(
      ADMIN_RESOURCES_KEY,
      SAMPLE_ADMIN_RESOURCES
    );
  },

  saveAdminResources(items: AdminLearningResourceRecord[]): AdminLearningResourceRecord[] {
    writeDemoStorage(ADMIN_RESOURCES_KEY, items);
    return items;
  },

  getAdminSettings(): AdminSettingsState {
    return readDemoStorage<AdminSettingsState>(ADMIN_SETTINGS_KEY, DEFAULT_ADMIN_SETTINGS);
  },

  saveAdminSettings(settings: AdminSettingsState): AdminSettingsState {
    writeDemoStorage(ADMIN_SETTINGS_KEY, settings);
    return settings;
  },
};
