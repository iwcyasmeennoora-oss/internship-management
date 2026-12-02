import { SAMPLE_ADMIN_INTERNS } from '../data/sampleAdminData';
import { SAMPLE_INTERN_PROFILE } from '../data/samplePortalData';
import { AdminInternRecord } from '../types/admin';
import { InternProfile } from '../types/portal';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

const PROFILE_KEY = 'intern_profile';
const ADMIN_INTERNS_KEY = 'admin_interns';

export const internsService = {
  getInternProfile(): InternProfile {
    return readDemoStorage<InternProfile>(PROFILE_KEY, SAMPLE_INTERN_PROFILE);
  },

  saveInternProfile(profile: InternProfile): InternProfile {
    writeDemoStorage(PROFILE_KEY, profile);
    return profile;
  },

  resetInternProfile(): InternProfile {
    writeDemoStorage(PROFILE_KEY, SAMPLE_INTERN_PROFILE);
    return SAMPLE_INTERN_PROFILE;
  },

  getAdminInterns(): AdminInternRecord[] {
    return readDemoStorage<AdminInternRecord[]>(ADMIN_INTERNS_KEY, SAMPLE_ADMIN_INTERNS);
  },

  saveAdminInterns(interns: AdminInternRecord[]): AdminInternRecord[] {
    writeDemoStorage(ADMIN_INTERNS_KEY, interns);
    return interns;
  },
};
