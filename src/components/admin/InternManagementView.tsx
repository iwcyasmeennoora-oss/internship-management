import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Power, Search, X } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminDepartment, AdminInternRecord } from '../../types/admin';
import { isDateRangeValid, isValidEmail } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface InternManagementViewProps {
  interns: AdminInternRecord[];
  onAddIntern: (intern: AdminInternRecord) => void;
  onUpdateIntern: (intern: AdminInternRecord) => void;
  onNavigateDashboard: () => void;
}

const INTERNSHIP_STATUS_TONE: Record<AdminInternRecord['internshipStatus'], StatusTone> = {
  Active: 'success',
  'In Trial': 'info',
  Completed: 'neutral',
};

export const InternManagementView: React.FC<InternManagementViewProps> = ({
  interns,
  onAddIntern,
  onUpdateIntern,
  onNavigateDashboard,
}) => {
  const { adminSettings, showToast, requestConfirm } = usePortalState();
  const departments = adminSettings.departments;
  const batches = adminSettings.batches;

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'All' | string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AdminInternRecord['internshipStatus']>('All');
  const [accountFilter, setAccountFilter] = useState<'All' | AdminInternRecord['accountStatus']>('All');
  const [selectedId, setSelectedId] = useState<string>(interns[0]?.id ?? '');
  const [formMode, setFormMode] = useState<'closed' | 'add' | 'edit'>('closed');

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState<string>(departments[1] ?? departments[0] ?? 'Frontend Engineering');
  const [batch, setBatch] = useState<string>(batches[0] ?? 'BATCH-F26-ENG-04');
  const [supervisor, setSupervisor] = useState('Arthur Vance');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2027-02-26');
  const [internshipStatus, setInternshipStatus] =
    useState<AdminInternRecord['internshipStatus']>('In Trial');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const filteredInterns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return interns.filter((item) => {
      const matchesQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.batch.toLowerCase().includes(q) ||
        item.supervisor.toLowerCase().includes(q);
      const matchesDept = deptFilter === 'All' || item.department === deptFilter;
      const matchesStatus = statusFilter === 'All' || item.internshipStatus === statusFilter;
      const matchesAcc = accountFilter === 'All' || item.accountStatus === accountFilter;
      return matchesQ && matchesDept && matchesStatus && matchesAcc;
    });
  }, [interns, search, deptFilter, statusFilter, accountFilter]);

  const selectedIntern =
    filteredInterns.find((i) => i.id === selectedId) ?? filteredInterns[0] ?? null;

  const openAddForm = () => {
    setFormMode('add');
    setFormErrors({});
    setName('');
    setEmail('');
    setDepartment(departments[1] ?? departments[0] ?? 'Frontend Engineering');
    setBatch(batches[0] ?? 'BATCH-F26-ENG-04');
    setSupervisor('Arthur Vance');
    setStartDate('2026-12-01');
    setEndDate('2027-02-26');
    setInternshipStatus('In Trial');
  };

  const openEditForm = (intern: AdminInternRecord) => {
    setFormMode('edit');
    setFormErrors({});
    setName(intern.name);
    setEmail(intern.email);
    setDepartment(intern.department);
    setBatch(intern.batch);
    setSupervisor(intern.supervisor);
    setStartDate(intern.startDate);
    setEndDate(intern.endDate);
    setInternshipStatus(intern.internshipStatus);
  };

  const validateForm = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (!isValidEmail(email)) {
      errors.email = 'Enter a valid email address (e.g., name@domain.edu).';
    } else if (
      formMode === 'add' &&
      interns.some((i) => i.email.toLowerCase() === email.trim().toLowerCase())
    ) {
      errors.email = 'An intern with this email address already exists in the directory.';
    } else if (
      formMode === 'edit' &&
      selectedIntern &&
      interns.some(
        (i) => i.id !== selectedIntern.id && i.email.toLowerCase() === email.trim().toLowerCase()
      )
    ) {
      errors.email = 'Another intern already uses this email address.';
    }
    if (!batch.trim()) {
      errors.batch = 'Select or assign a cohort batch.';
    }
    if (supervisor.trim().length < 2) {
      errors.supervisor = 'Supervisor name must be at least 2 characters.';
    }
    if (!isDateRangeValid(startDate, endDate)) {
      errors.dates = 'End date must be on or after the internship start date.';
    }
    return errors;
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      showToast('error', 'Please resolve the highlighted intern form fields.');
      return;
    }

    setIsSaving(true);
    setFormErrors({});

    if (formMode === 'add') {
      const created: AdminInternRecord = {
        id: `int-demo-${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        department: department as AdminDepartment,
        batch: batch.trim(),
        supervisor: supervisor.trim(),
        startDate,
        endDate,
        accountStatus: 'Active',
        internshipStatus,
        trialStatus: internshipStatus === 'In Trial' ? 'Pending Review' : 'Approved',
        attendanceRate: 100,
        overallScore: 85.0,
      };
      onAddIntern(created);
      setSelectedId(created.id);
      showToast('success', `Added ${created.name} to the intern directory (Demo).`);
    } else if (formMode === 'edit' && selectedIntern) {
      onUpdateIntern({
        ...selectedIntern,
        name: name.trim(),
        email: email.trim(),
        department: department as AdminDepartment,
        batch: batch.trim(),
        supervisor: supervisor.trim(),
        startDate,
        endDate,
        internshipStatus,
      });
      showToast('success', `Updated ${name.trim()}'s assignment and dates (Demo).`);
    }

    setFormMode('closed');
    setIsSaving(false);
  };

  const handleToggleAccountStatus = (intern: AdminInternRecord) => {
    const nextStatus = intern.accountStatus === 'Active' ? 'Deactivated' : 'Active';
    requestConfirm({
      title:
        nextStatus === 'Deactivated'
          ? `Deactivate ${intern.name}'s Account?`
          : `Reactivate ${intern.name}'s Account?`,
      description:
        nextStatus === 'Deactivated'
          ? 'This will mark the intern account as Deactivated in the local demo directory and record an audit log entry.'
          : 'This will restore the intern account to Active status in the local demo directory.',
      confirmLabel: nextStatus === 'Deactivated' ? 'Deactivate Account' : 'Activate Account',
      tone: nextStatus === 'Deactivated' ? 'danger' : 'primary',
      onConfirm: () => {
        onUpdateIntern({
          ...intern,
          accountStatus: nextStatus,
        });
        showToast(
          nextStatus === 'Active' ? 'success' : 'info',
          `${intern.name} account status updated to ${nextStatus} (Demo).`
        );
      },
    });
  };

  const batchOptions = useMemo(() => {
    const combined = new Set(batches);
    if (batch && !combined.has(batch)) combined.add(batch);
    return Array.from(combined);
  }, [batches, batch]);

  const deptOptions = useMemo(() => {
    const combined = new Set(departments);
    if (department && !combined.has(department)) combined.add(department);
    return Array.from(combined);
  }, [departments, department]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Intern Management"
        subtitle="Manage intern directory records, batch & department assignments, durations, supervisors, and account state."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Intern Management"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <button
            type="button"
            onClick={formMode === 'add' ? () => setFormMode('closed') : openAddForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {formMode === 'add' ? (
              <>
                <X className="w-4 h-4" />
                <span>Cancel Add</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Add Intern (Demo)</span>
              </>
            )}
          </button>
        }
      />

      <DemoNoticeBanner message="Adding, editing, or activating/deactivating intern accounts validates locally and persists to browser localStorage only." />

      {/* Add / Edit Intern Form */}
      {formMode !== 'closed' && (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
            <h2 className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em]">
              {formMode === 'add' ? 'Add New Intern (Demo)' : `Edit Intern: ${selectedIntern?.name}`}
            </h2>
            <button
              type="button"
              onClick={() => setFormMode('closed')}
              className="text-xs text-[#68738A] hover:text-[#17233B] cursor-pointer transition-colors"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSaveForm} noValidate className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="int-name" className="block text-xs font-medium text-[#17233B] mb-1">
                Full Name *
              </label>
              <input
                id="int-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormErrors((prev) => ({ ...prev, name: '' }));
                }}
                placeholder="Jordan Blake"
                className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {formErrors.name && <p className="text-[11px] text-[#B54147] mt-1">{formErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="int-email" className="block text-xs font-medium text-[#17233B] mb-1">
                Email Address *
              </label>
              <input
                id="int-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="jordan.blake@sample.edu"
                className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {formErrors.email && <p className="text-[11px] text-[#B54147] mt-1">{formErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="int-dept" className="block text-xs font-medium text-[#17233B] mb-1">
                Department Assignment
              </label>
              <select
                id="int-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              >
                {deptOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="int-batch" className="block text-xs font-medium text-[#17233B] mb-1">
                Batch Assignment
              </label>
              <select
                id="int-batch"
                value={batch}
                onChange={(e) => {
                  setBatch(e.target.value);
                  setFormErrors((prev) => ({ ...prev, batch: '' }));
                }}
                className="w-full h-9 px-2.5 text-xs font-mono rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              >
                {batchOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              {formErrors.batch && <p className="text-[11px] text-[#B54147] mt-1">{formErrors.batch}</p>}
            </div>

            <div>
              <label htmlFor="int-sup" className="block text-xs font-medium text-[#17233B] mb-1">
                Supervisor Assignment *
              </label>
              <input
                id="int-sup"
                type="text"
                value={supervisor}
                onChange={(e) => {
                  setSupervisor(e.target.value);
                  setFormErrors((prev) => ({ ...prev, supervisor: '' }));
                }}
                className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {formErrors.supervisor && (
                <p className="text-[11px] text-[#B54147] mt-1">{formErrors.supervisor}</p>
              )}
            </div>

            <div>
              <label htmlFor="int-start" className="block text-xs font-medium text-[#17233B] mb-1">
                Start Date *
              </label>
              <input
                id="int-start"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setFormErrors((prev) => ({ ...prev, dates: '' }));
                }}
                className="w-full h-9 px-2.5 text-xs font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
            </div>

            <div>
              <label htmlFor="int-end" className="block text-xs font-medium text-[#17233B] mb-1">
                End Date *
              </label>
              <input
                id="int-end"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setFormErrors((prev) => ({ ...prev, dates: '' }));
                }}
                className="w-full h-9 px-2.5 text-xs font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {formErrors.dates && <p className="text-[11px] text-[#B54147] mt-1">{formErrors.dates}</p>}
            </div>

            <div>
              <label htmlFor="int-status" className="block text-xs font-medium text-[#17233B] mb-1">
                Internship Status
              </label>
              <select
                id="int-status"
                value={internshipStatus}
                onChange={(e) =>
                  setInternshipStatus(e.target.value as AdminInternRecord['internshipStatus'])
                }
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              >
                <option value="In Trial">In Trial</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormMode('closed')}
                className="px-4 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#4D5870] hover:text-[#17233B] cursor-pointer transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:opacity-60 text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
              >
                {formMode === 'add' ? 'Add Intern to Demo Directory' : 'Apply Changes (Demo)'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-60">
            <Search
              className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, batch..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="h-9 px-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by account status"
            value={accountFilter}
            onChange={(e) =>
              setAccountFilter(e.target.value as 'All' | AdminInternRecord['accountStatus'])
            }
            className="h-9 px-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
          >
            <option value="All">All Accounts</option>
            <option value="Active">Active Accounts</option>
            <option value="Deactivated">Deactivated Accounts</option>
          </select>
        </div>

        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E8E8E5] self-start">
          {(['All', 'In Trial', 'Active', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-[#101C36] text-white'
                  : 'text-[#68738A] hover:text-[#17233B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Table + Detail Panel */}
      {filteredInterns.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <section className="xl:col-span-8 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
                    <th className="py-3 px-5">Intern</th>
                    <th className="py-3 px-4">Department &amp; Batch</th>
                    <th className="py-3 px-4">Supervisor</th>
                    <th className="py-3 px-4">Account</th>
                    <th className="py-3 px-5">Internship</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFE9] text-sm">
                  {filteredInterns.map((intern) => {
                    const isSelected = intern.id === selectedIntern?.id;
                    return (
                      <tr
                        key={intern.id}
                        onClick={() => setSelectedId(intern.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#3157C8]/[0.05]' : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-[#17233B]">{intern.name}</div>
                          <div className="text-xs text-[#68738A]">{intern.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-xs text-[#17233B]">{intern.department}</div>
                          <div className="text-[11px] font-mono text-[#68738A] mt-0.5">
                            {intern.batch}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#4D5870] whitespace-nowrap">
                          {intern.supervisor}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusText
                            variant="inline"
                            label={intern.accountStatus}
                            tone={intern.accountStatus === 'Active' ? 'success' : 'neutral'}
                          />
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <StatusText
                            variant="inline"
                            label={intern.internshipStatus}
                            tone={INTERNSHIP_STATUS_TONE[intern.internshipStatus]}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {selectedIntern && (
            <section className="xl:col-span-4 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-4">
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em]">
                    {selectedIntern.name}
                  </h2>
                  <p className="text-xs text-[#68738A] mt-0.5">{selectedIntern.email}</p>
                </div>
                <StatusText
                  label={selectedIntern.accountStatus}
                  tone={selectedIntern.accountStatus === 'Active' ? 'success' : 'neutral'}
                />
              </div>

              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#68738A]">Department</dt>
                  <dd className="font-medium text-[#17233B] text-right">
                    {selectedIntern.department}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#68738A]">Batch</dt>
                  <dd className="font-mono font-medium text-[#17233B]">{selectedIntern.batch}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#68738A]">Supervisor</dt>
                  <dd className="font-medium text-[#17233B]">{selectedIntern.supervisor}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#68738A]">Internship Duration</dt>
                  <dd className="font-mono font-medium text-[#17233B] tabular-nums">
                    {selectedIntern.startDate} → {selectedIntern.endDate}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#68738A]">Trial Status</dt>
                  <dd className="font-medium text-[#17233B]">{selectedIntern.trialStatus}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#68738A]">Attendance Rate</dt>
                  <dd className="font-mono font-semibold text-[#17233B] tabular-nums">
                    {selectedIntern.attendanceRate.toFixed(1)}%
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#68738A]">Performance Score</dt>
                  <dd className="font-mono font-semibold text-[#17233B] tabular-nums">
                    {selectedIntern.overallScore.toFixed(1)} / 100
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-[#EFEFE9] flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => openEditForm(selectedIntern)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#3157C8]" />
                  <span>Edit Assignment &amp; Duration (Demo)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleAccountStatus(selectedIntern)}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedIntern.accountStatus === 'Active'
                      ? 'bg-[#C44F55]/[0.07] hover:bg-[#C44F55]/[0.12] text-[#B54147] border border-[#C44F55]/25'
                      : 'bg-[#168568]/[0.08] hover:bg-[#168568]/[0.14] text-[#168568] border border-[#168568]/22'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>
                    {selectedIntern.accountStatus === 'Active'
                      ? 'Deactivate Account (Demo)'
                      : 'Activate Account (Demo)'}
                  </span>
                </button>
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <p className="font-display text-sm font-semibold text-[#17233B]">No intern records match these filters</p>
          <p className="font-support text-xs text-[#68738A] mt-1">
            Clear your search or choose another department, account, or status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDeptFilter('All');
              setStatusFilter('All');
              setAccountFilter('All');
            }}
            className="mt-3 px-3.5 py-2 rounded-lg border border-[#E8E8E5] bg-white text-xs font-medium text-[#17233B] hover:bg-[#FAF9F6] cursor-pointer transition-colors whitespace-nowrap"
          >
            Reset Directory Filters
          </button>
        </section>
      )}
    </div>
  );
};
