import { SAMPLE_ADMIN_TASK_PACKS } from '../data/sampleAdminData';
import { SAMPLE_WEEKLY_TASKS } from '../data/samplePortalData';
import { AdminTaskPack } from '../types/admin';
import { WeeklyTaskItem } from '../types/portal';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

const INTERN_TASKS_KEY = 'intern_weekly_tasks';
const ADMIN_PACKS_KEY = 'admin_task_packs';
const FRIDAY_PACKAGE_KEY = 'intern_friday_demo_package';

export interface FridayDemoPackageState {
  githubUrl: string;
  liveUrl: string;
  videoUrl: string;
  prepared: boolean;
}

const DEFAULT_FRIDAY_PACKAGE: FridayDemoPackageState = {
  githubUrl: 'https://github.com/example-intern/vireleo-sample',
  liveUrl: 'https://preview-sample.vireleo.example/week6-demo',
  videoUrl: '',
  prepared: false,
};

export const weeklyTasksService = {
  getInternTasks(): WeeklyTaskItem[] {
    return readDemoStorage<WeeklyTaskItem[]>(INTERN_TASKS_KEY, SAMPLE_WEEKLY_TASKS);
  },

  saveInternTasks(tasks: WeeklyTaskItem[]): WeeklyTaskItem[] {
    writeDemoStorage(INTERN_TASKS_KEY, tasks);
    return tasks;
  },

  getFridayDemoPackage(): FridayDemoPackageState {
    return readDemoStorage<FridayDemoPackageState>(FRIDAY_PACKAGE_KEY, DEFAULT_FRIDAY_PACKAGE);
  },

  saveFridayDemoPackage(pkg: FridayDemoPackageState): FridayDemoPackageState {
    writeDemoStorage(FRIDAY_PACKAGE_KEY, pkg);
    return pkg;
  },

  getAdminTaskPacks(): AdminTaskPack[] {
    return readDemoStorage<AdminTaskPack[]>(ADMIN_PACKS_KEY, SAMPLE_ADMIN_TASK_PACKS);
  },

  saveAdminTaskPacks(packs: AdminTaskPack[]): AdminTaskPack[] {
    writeDemoStorage(ADMIN_PACKS_KEY, packs);
    return packs;
  },
};
