import { SAMPLE_ADMIN_PERFORMANCE_ROWS } from '../data/sampleAdminData';
import {
  SAMPLE_COMPETENCIES,
  SAMPLE_REVIEWER_SUGGESTIONS,
  SAMPLE_WEEKLY_SCORES,
} from '../data/samplePortalData';
import { AdminInternPerformanceRow } from '../types/admin';
import {
  PerformanceCompetency,
  ReviewerSuggestionItem,
  WeeklyScorePoint,
} from '../types/portal';

export const performanceService = {
  getInternCompetencies(): PerformanceCompetency[] {
    return SAMPLE_COMPETENCIES;
  },

  getWeeklyScores(): WeeklyScorePoint[] {
    return SAMPLE_WEEKLY_SCORES;
  },

  getReviewerSuggestions(): ReviewerSuggestionItem[] {
    return SAMPLE_REVIEWER_SUGGESTIONS;
  },

  getAdminPerformanceRows(): AdminInternPerformanceRow[] {
    return SAMPLE_ADMIN_PERFORMANCE_ROWS;
  },
};
