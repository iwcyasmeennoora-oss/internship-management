import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Power, Search, X } from 'lucide-react';
import { AdminDepartment, AdminInternRecord } from '../../types/admin';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface InternManagementViewProps {
  interns: AdminInternRecord[];
  onAddIntern: (intern: AdminInternRecord) => void;
  onUpdateIntern: (intern: AdminInternRecord) => void;
  onNavigateDashboard: () => void;
}

const DEPARTMENTS: AdminDepartment[] = [
  'Platform & Product Systems',
  'Frontend Engineering',
  'Data & Analytics',
  'Quality & Reliability',
];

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
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'All' | AdminDepartment>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AdminInternRecord['internshipStatus']>('All');
  const [selectedId, setSelectedId] = useState<string>(interns[0]?.id ?? '');
  const [formMode, setFormMode] = useState<'closed' | 'add' | 'edit'>('closed');

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState<AdminDepartment>('Frontend Engineering');
  const [batch, setBatch] = useState('BATCH-F26-ENG-04');
  const [supervisor, setSupervisor] = useState('Arthur Vance');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2027-02-26');
  const [internshipStatus, setInternshipStatus] =
    useState<AdminInternRecord['internshipStatus']>('In Trial');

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
      return matchesQ && matchesDept && matchesStatus;
    });
  }, [interns, search, deptFilter, statusFilter]);

  const selectedIntern =
    filteredInterns.find((i) => i.id === selectedId) ?? filteredInterns[0] ?? null;

  const openAddForm = () => {
    setFormMode('add');
    setName('');
    setEmail('');
    setDepartment('Frontend Engineering');
    setBatch('BATCH-F26-ENG-04');
    setSupervisor('Arthur Vance');
    setStartDate('2026-12-01');
    setEndDate('2027-02-26');
    setInternshipStatus('In Trial');
  };

  const openEditForm = (intern: AdminInternRecord) => {
    setFormMode('edit');
    setName(intern.name);
    setEmail(intern.email);
    setDepartment(intern.department);
    setBatch(intern.batch);
    setSupervisor(intern.supervisor);
    setStartDate(intern.startDate);
    setEndDate(intern.endDate);
    setInternshipStatus(intern.internshipStatus);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    if (formMode === 'add') {
      const created: AdminInternRecord = {
        id: `int-demo-${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        department,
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
    } else if (formMode === 'edit' && selectedIntern) {
      onUpdateIntern({
        ...selectedIntern,
        name: name.trim(),
        email: email.trim(),
        department,
        batch: batch.trim(),
        supervisor: supervisor.trim(),
        startDate,
        endDate,
        internshipStatus,
      });
    }
    setFormMode('closed');
  };

  const handleToggleAccountStatus = (intern: AdminInternRecord) => {
    onUpdateIntern({
      ...intern,
      accountStatus: intern.accountStatus === 'Active' ? 'Deactivated' : 'Active',
    });
  };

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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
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

      <DemoNoticeBanner message="Adding, editing, or activating/deactivating intern accounts updates local browser preview state only." />

      {/* Add / Edit Intern Form */}
      {formMode !== 'closed' && (
        <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-[#0B1530]">
              {formMode === 'add' ? 'Add New Intern (Demo)' : `Edit Intern: ${selectedIntern?.name}`}
            </h2>
            <button
              type="button"
              onClick={() => setFormMode('closed')}
              className="text-xs text-[#64748B] hover:text-[#0B1530] cursor-pointer"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSaveForm} className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="int-name" className="block text-xs font-medium text-[#0B1530] mb-1">
                Full Name *
              </label>
              <input
                id="int-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Blake"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div>
              <label htmlFor="int-email" className="block text-xs font-medium text-[#0B1530] mb-1">
                Email Address *
              </label>
              <input
                id="int-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan.blake@sample.edu"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div>
              <label htmlFor="int-dept" className="block text-xs font-medium text-[#0B1530] mb-1">
                Department Assignment
              </label>
              <select
                id="int-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value as AdminDepartment)}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-[#0B1530]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="int-batch" className="block text-xs font-medium text-[#0B1530] mb-1">
                Batch Assignment
              </label>
              <input
                id="int-batch"
                type="text"
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div>
              <label htmlFor="int-sup" className="block text-xs font-medium text-[#0B1530] mb-1">
                Supervisor Assignment
              </label>
              <input
                id="int-sup"
                type="text"
                value={supervisor}
                onChange={(e) => setSupervisor(e.target.value)}
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div>
              <label htmlFor="int-start" className="block text-xs font-medium text-[#0B1530] mb-1">
                Start Date
              </label>
              <input
                id="int-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div>
              <label htmlFor="int-end" className="block text-xs font-medium text-[#0B1530] mb-1">
                End Date
              </label>
              <input
                id="int-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div>
              <label htmlFor="int-status" className="block text-xs font-medium text-[#0B1530] mb-1">
                Internship Status
              </label>
              <select
                id="int-status"
                value={internshipStatus}
                onChange={(e) =>
                  setInternshipStatus(e.target.value as AdminInternRecord['internshipStatus'])
                }
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-[#0B1530]"
              >
                <option value="In Trial">In Trial</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium cursor-pointer"
              >
                {formMode === 'add' ? 'Add Intern to Demo Directory' : 'Apply Changes (Demo)'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, batch..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-[#0B1530]"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as 'All' | AdminDepartment)}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-[#0B1530]"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200 self-start">
          {(['All', 'In Trial', 'Active', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-[#0B1530] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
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
          <section className="xl:col-span-8 bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F5F7FC]/70 text-xs font-semibold text-[#64748B]">
                    <th className="py-3 px-5">Intern</th>
                    <th className="py-3 px-4">Department &amp; Batch</th>
                    <th className="py-3 px-4">Supervisor</th>
                    <th className="py-3 px-4">Account</th>
                    <th className="py-3 px-5">Internship</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredInterns.map((intern) => {
                    const isSelected = intern.id === selectedIntern?.id;
                    return (
                      <tr
                        key={intern.id}
                        onClick={() => setSelectedId(intern.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#2563EB]/[0.05]' : 'hover:bg-[#F5F7FC]/60'
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-[#0B1530]">{intern.name}</div>
                          <div className="text-xs text-[#64748B]">{intern.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-xs text-[#0B1530]">{intern.department}</div>
                          <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                            {intern.batch}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#0B1530] whitespace-nowrap">
                          {intern.supervisor}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusText
                            label={intern.accountStatus}
                            tone={intern.accountStatus === 'Active' ? 'success' : 'neutral'}
                          />
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <StatusText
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
            <section className="xl:col-span-4 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-4">
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-semibold text-[#0B1530]">
                    {selectedIntern.name}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">{selectedIntern.email}</p>
                </div>
                <StatusText
                  label={selectedIntern.accountStatus}
                  tone={selectedIntern.accountStatus === 'Active' ? 'success' : 'neutral'}
                />
              </div>

              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Department</dt>
                  <dd className="font-medium text-[#0B1530] text-right">
                    {selectedIntern.department}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Batch</dt>
                  <dd className="font-mono font-medium text-[#0B1530]">{selectedIntern.batch}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Supervisor</dt>
                  <dd className="font-medium text-[#0B1530]">{selectedIntern.supervisor}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Internship Duration</dt>
                  <dd className="font-mono font-medium text-[#0B1530] tabular-nums">
                    {selectedIntern.startDate} → {selectedIntern.endDate}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Trial Status</dt>
                  <dd className="font-medium text-[#0B1530]">{selectedIntern.trialStatus}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Attendance Rate</dt>
                  <dd className="font-mono font-semibold text-[#0B1530] tabular-nums">
                    {selectedIntern.attendanceRate.toFixed(1)}%
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Performance Score</dt>
                  <dd className="font-mono font-semibold text-[#0B1530] tabular-nums">
                    {selectedIntern.overallScore.toFixed(1)} / 100
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-slate-100 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => openEditForm(selectedIntern)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Edit Assignment &amp; Duration (Demo)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleAccountStatus(selectedIntern)}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    selectedIntern.accountStatus === 'Active'
                      ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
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
        <section className="bg-white rounded-xl border border-slate-200/90 p-10 text-center">
          <p className="text-sm font-semibold text-[#0B1530]">No intern records match these filters</p>
          <p className="text-xs text-[#64748B] mt-1">
            Clear your search or choose another department/status filter.
          </p>
        </section>
      )}
    </div>
  );
};
