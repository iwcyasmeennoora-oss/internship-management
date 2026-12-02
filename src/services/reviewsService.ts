import { SAMPLE_ADMIN_TRIALS, SAMPLE_AUDIT_LOGS } from '../data/sampleAdminData';
import { AdminTrialRecord, AuditLogEntry } from '../types/admin';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

const TRIALS_KEY = 'admin_trials';
const AUDIT_LOGS_KEY = 'admin_audit_logs';

export const reviewsService = {
  getTrials(): AdminTrialRecord[] {
    return readDemoStorage<AdminTrialRecord[]>(TRIALS_KEY, SAMPLE_ADMIN_TRIALS);
  },

  saveTrials(trials: AdminTrialRecord[]): AdminTrialRecord[] {
    writeDemoStorage(TRIALS_KEY, trials);
    return trials;
  },

  getAuditLogs(): AuditLogEntry[] {
    return readDemoStorage<AuditLogEntry[]>(AUDIT_LOGS_KEY, SAMPLE_AUDIT_LOGS);
  },

  saveAuditLogs(logs: AuditLogEntry[]): AuditLogEntry[] {
    writeDemoStorage(AUDIT_LOGS_KEY, logs);
    return logs;
  },
};
