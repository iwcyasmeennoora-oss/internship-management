import { SAMPLE_ADMIN_DOCUMENTS } from '../data/sampleAdminData';
import { SAMPLE_DOCUMENTS } from '../data/samplePortalData';
import { AdminDocumentRecord } from '../types/admin';
import { PortalDocumentItem } from '../types/portal';
import { readDemoStorage, writeDemoStorage } from './demoStorage';

const INTERN_DOCS_KEY = 'intern_documents';
const ADMIN_DOCS_KEY = 'admin_documents';

export const documentsService = {
  getInternDocuments(): PortalDocumentItem[] {
    return readDemoStorage<PortalDocumentItem[]>(INTERN_DOCS_KEY, SAMPLE_DOCUMENTS);
  },

  saveInternDocuments(docs: PortalDocumentItem[]): PortalDocumentItem[] {
    writeDemoStorage(INTERN_DOCS_KEY, docs);
    return docs;
  },

  getAdminDocuments(): AdminDocumentRecord[] {
    return readDemoStorage<AdminDocumentRecord[]>(ADMIN_DOCS_KEY, SAMPLE_ADMIN_DOCUMENTS);
  },

  saveAdminDocuments(docs: AdminDocumentRecord[]): AdminDocumentRecord[] {
    writeDemoStorage(ADMIN_DOCS_KEY, docs);
    return docs;
  },
};
