import { SAMPLE_ADMIN_WEEKLY_SUBMISSIONS } from '../data/sampleAdminData';
import { SAMPLE_SUBMISSIONS } from '../data/samplePortalData';
import { AdminWeeklySubmissionItem } from '../types/admin';
import { SubmissionItem } from '../types/portal';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

const INTERN_SUBMISSIONS_KEY = 'intern_submissions';
const ADMIN_WEEKLY_SUBMISSIONS_KEY = 'admin_weekly_submissions';

export const submissionsService = {
  getInternSubmissions(): SubmissionItem[] {
    return readDemoStorage<SubmissionItem[]>(INTERN_SUBMISSIONS_KEY, SAMPLE_SUBMISSIONS);
  },

  saveInternSubmissions(items: SubmissionItem[]): SubmissionItem[] {
    writeDemoStorage(INTERN_SUBMISSIONS_KEY, items);
    return items;
  },

  getAdminWeeklySubmissions(): AdminWeeklySubmissionItem[] {
    return readDemoStorage<AdminWeeklySubmissionItem[]>(
      ADMIN_WEEKLY_SUBMISSIONS_KEY,
      SAMPLE_ADMIN_WEEKLY_SUBMISSIONS
    );
  },

  saveAdminWeeklySubmissions(items: AdminWeeklySubmissionItem[]): AdminWeeklySubmissionItem[] {
    writeDemoStorage(ADMIN_WEEKLY_SUBMISSIONS_KEY, items);
    return items;
  },
};
