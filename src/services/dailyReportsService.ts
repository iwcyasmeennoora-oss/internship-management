import { SAMPLE_ADMIN_REPORT_REVIEWS } from '../data/sampleAdminData';
import { SAMPLE_DAILY_REPORTS } from '../data/samplePortalData';
import { AdminDailyReportReviewItem } from '../types/admin';
import { DailyReportItem } from '../types/portal';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

const INTERN_REPORTS_KEY = 'intern_daily_reports';
const ADMIN_REPORTS_KEY = 'admin_daily_report_reviews';

export const dailyReportsService = {
  getInternReports(): DailyReportItem[] {
    return readDemoStorage<DailyReportItem[]>(INTERN_REPORTS_KEY, SAMPLE_DAILY_REPORTS);
  },

  saveInternReports(reports: DailyReportItem[]): DailyReportItem[] {
    writeDemoStorage(INTERN_REPORTS_KEY, reports);
    return reports;
  },

  getAdminReportReviews(): AdminDailyReportReviewItem[] {
    return readDemoStorage<AdminDailyReportReviewItem[]>(
      ADMIN_REPORTS_KEY,
      SAMPLE_ADMIN_REPORT_REVIEWS
    );
  },

  saveAdminReportReviews(reviews: AdminDailyReportReviewItem[]): AdminDailyReportReviewItem[] {
    writeDemoStorage(ADMIN_REPORTS_KEY, reviews);
    return reviews;
  },
};
