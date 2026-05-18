import React, { useState, useMemo } from 'react';
import { apiFetch, useStore } from '../store';
import { Ticket } from '../types';
import { FileText, Download, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { PeriodSelector } from './PeriodSelector';
import { Period, filterTicketsByPeriod } from '../utils/dateUtils';

const API_URL = import.meta.env.VITE_API_URL || 'https://ticketing.marbu.in';

export const CustomReport: React.FC = () => {
  const { tickets, users, currentUser, comments, activities, projects } = useStore();
  const [reportType, setReportType] = useState<'client' | 'project' | 'developer'>('client');
  const [selectedId, setSelectedId] = useState<string>('');
  const [period, setPeriod] = useState<Period>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [generatedReport, setGeneratedReport] = useState<Ticket[] | null>(null);

  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState<Record<string, boolean>>({});
  const [isExporting, setIsExporting] = useState(false);

  if (!currentUser || (currentUser.role !== 'pm' && currentUser.role !== 'admin')) {
    return null;
  }

  const availableClients = useMemo(() => {
    if (currentUser.role === 'admin') return users.filter(u => u.role === 'client');
    return users.filter(u => u.role === 'client' && u.assignedPmId === currentUser.id);
  }, [currentUser, users]);

  const availableDevelopers = useMemo(() => {
    if (currentUser.role === 'admin') return users.filter(u => u.role === 'developer');
    const devs = new Set<string>();
    availableClients.forEach(c => {
      (c.assignedDeveloperIds || []).forEach(dId => devs.add(dId));
    });
    return users.filter(u => u.role === 'developer' && devs.has(u.id));
  }, [currentUser, users, availableClients]);

  const availableProjects = useMemo(() => {
    if (currentUser.role === 'admin') return projects;
    const clientIds = availableClients.map(c => c.id);
    return projects.filter(p => clientIds.includes(p.clientId));
  }, [currentUser, projects, availableClients]);

  const periodLabel = useMemo(() => {
    switch (period) {
      case 'today': return 'today';
      case 'week': return 'this week';
      case 'month': return 'this month';
      case 'year': return 'this year';
      case 'custom':
        if (customStart || customEnd)
          return `between ${customStart || 'beginning'} and ${customEnd || 'now'}`;
        return 'all time';
      default: return 'all time';
    }
  }, [period, customStart, customEnd]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;

    let filtered = tickets.filter(t => !t.deletedAt);

    if (reportType === 'client') {
      filtered = filtered.filter(t => t.clientId === selectedId);
    } else if (reportType === 'project') {
      filtered = filtered.filter(t => t.projectId === selectedId);
    } else {
      filtered = filtered.filter(t => (t.assignedDeveloperIds || []).includes(selectedId));
      if (currentUser.role === 'pm') {
        const clientIds = availableClients.map(c => c.id);
        filtered = filtered.filter(t => clientIds.includes(t.clientId));
      }
    }

    filtered = filterTicketsByPeriod(filtered, period, customStart, customEnd);
    setGeneratedReport(filtered);
    setExpandedTicketId(null);
  };

  const generateSummaryForTicket = async (ticket: Ticket): Promise<string> => {
    const ticketComments = comments
      .filter(c => c.ticketId === ticket.id)
      .map(c => c.content);

    const ticketActivities = activities
      .filter(a => a.ticketId === ticket.id)
      .map(a => `${a.type}: ${a.content || a.newValue || ''}`);

    const response = await apiFetch(`${API_URL}/api/ai/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: ticket.title,
        description: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
        comments: ticketComments,
        activities: ticketActivities,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to generate summary.');
    }

    const data = await response.json();
    return data.summary || 'No summary generated.';
  };

  const handleRowClick = async (ticket: Ticket) => {
    if (expandedTicketId === ticket.id) {
      setExpandedTicketId(null);
      return;
    }

    setExpandedTicketId(ticket.id);
    if (summaries[ticket.id] || isGenerating[ticket.id]) return;

    setIsGenerating(prev => ({ ...prev, [ticket.id]: true }));

    try {
      const text = await generateSummaryForTicket(ticket);
      setSummaries(prev => ({ ...prev, [ticket.id]: text }));
    } catch (error) {
      console.error('Error generating summary:', error);
      setSummaries(prev => ({
        ...prev,
        [ticket.id]: 'Failed to generate summary. Check the server logs.',
      }));
    } finally {
      setIsGenerating(prev => ({ ...prev, [ticket.id]: false }));
    }
  };

  const handleExportDoc = async () => {
    if (!generatedReport) return;
    setIsExporting(true);

    const currentSummaries = { ...summaries };

    for (const ticket of generatedReport) {
      if (!currentSummaries[ticket.id]) {
        try {
          const text = await generateSummaryForTicket(ticket);
          currentSummaries[ticket.id] = text;
          setSummaries(prev => ({ ...prev, [ticket.id]: text }));
        } catch {
          currentSummaries[ticket.id] = 'Failed to generate summary.';
        }
      }
    }

    const reportName =
      reportType === 'project'
        ? projects.find(p => p.id === selectedId)?.name || 'Unknown'
        : users.find(u => u.id === selectedId)?.name || 'Unknown';

    const children: any[] = [
      new Paragraph({ text: `Report Results: ${reportName}`, heading: HeadingLevel.HEADING_1 }),
      new Paragraph({
        text: `Found ${generatedReport.length} tickets — ${periodLabel}`,
        spacing: { after: 400 },
      }),
    ];

    generatedReport.forEach(ticket => {
      const assignees = users.filter(u => (ticket.assignedDeveloperIds || []).includes(u.id));
      const assigneeNames =
        assignees.length > 0 ? assignees.map(a => a.name).join(', ') : 'Unassigned';
      const client = users.find(u => u.id === ticket.clientId)?.name;

      children.push(
        new Paragraph({
          text: `#${ticket.id}: ${ticket.title}`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 400, after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'Status: ', bold: true }),
            new TextRun(`${ticket.status.toUpperCase()} | `),
            new TextRun({ text: 'Priority: ', bold: true }),
            new TextRun(`${ticket.priority.toUpperCase()} | `),
            new TextRun({ text: 'Created: ', bold: true }),
            new TextRun(`${new Date(ticket.createdAt).toLocaleDateString()}`),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: reportType === 'developer' ? 'Client: ' : 'Assignees: ',
              bold: true,
            }),
            new TextRun(reportType === 'developer' ? client || 'Unknown' : assigneeNames),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({ children: [new TextRun({ text: 'AI Summary:', bold: true })] })
      );

      const summaryLines = (currentSummaries[ticket.id] || '').split('\n');
      summaryLines.forEach(line => {
        if (line.trim()) children.push(new Paragraph({ text: line.trim() }));
      });

      children.push(new Paragraph({ text: '', spacing: { after: 400 } }));
    });

    const doc = new Document({ sections: [{ properties: {}, children }] });

    Packer.toBlob(doc).then(blob => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Ticket_Report_${reportName.replace(/\s+/g, '_')}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setIsExporting(false);
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <span className="bg-slate-100 text-slate-800 px-2 py-1 rounded text-xs font-bold uppercase">Open</span>;
      case 'in-progress':
        return <span className="bg-blue-50 text-blue-800 px-2 py-1 rounded text-xs font-bold uppercase">In Progress</span>;
      case 'resolved':
        return <span className="bg-emerald-50 text-emerald-800 px-2 py-1 rounded text-xs font-bold uppercase">Resolved</span>;
      case 'closed':
        return <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold uppercase">Closed</span>;
      default:
        return <span className="bg-slate-100 text-slate-800 px-2 py-1 rounded text-xs font-bold uppercase">{status}</span>;
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-200 bg-slate-50">
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <FileText size={20} className="text-blue-600" />
          Generate Custom Report
        </h3>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Report Type
              </label>
              <select
                value={reportType}
                onChange={e => {
                  setReportType(e.target.value as 'client' | 'project' | 'developer');
                  setSelectedId('');
                  setGeneratedReport(null);
                }}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="client">By Client</option>
                <option value="project">By Project</option>
                <option value="developer">By Developer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                {reportType === 'client'
                  ? 'Select Client'
                  : reportType === 'project'
                  ? 'Select Project'
                  : 'Select Developer'}
              </label>
              <select
                value={selectedId}
                onChange={e => setSelectedId(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Select...</option>
                {reportType === 'client'
                  ? availableClients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))
                  : reportType === 'project'
                  ? availableProjects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))
                  : availableDevelopers.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Period
            </label>
            <PeriodSelector
              value={period}
              onChange={p => { setPeriod(p); setGeneratedReport(null); }}
              customStart={customStart}
              customEnd={customEnd}
              onCustomStartChange={setCustomStart}
              onCustomEndChange={setCustomEnd}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!selectedId}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-colors disabled:opacity-50 text-sm"
            >
              Generate Report
            </button>
          </div>
        </form>
      </div>

      {generatedReport && (
        <div className="p-0">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-white">
            <div>
              <h4 className="font-bold text-slate-900">
                Report Results:{' '}
                {users.find(u => u.id === selectedId)?.name ||
                  projects.find(p => p.id === selectedId)?.name}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Found {generatedReport.length} tickets — {periodLabel}
              </p>
            </div>
            <button
              onClick={handleExportDoc}
              disabled={isExporting}
              className="flex items-center gap-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md transition-colors disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating Summaries...
                </>
              ) : (
                <>
                  <Download size={16} /> Export to Doc
                </>
              )}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  {reportType === 'developer' && <th className="px-4 py-3">Client</th>}
                  {(reportType === 'client' || reportType === 'developer') && (
                    <th className="px-4 py-3">Project</th>
                  )}
                  {(reportType === 'client' || reportType === 'project') && (
                    <th className="px-4 py-3">Assignee</th>
                  )}
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Archived</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {generatedReport.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500 italic">
                      No tickets found for the selected criteria.
                    </td>
                  </tr>
                ) : (
                  generatedReport.map(ticket => (
                    <React.Fragment key={ticket.id}>
                      <tr
                        onClick={() => handleRowClick(ticket)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-slate-900 flex items-center gap-2">
                          {expandedTicketId === ticket.id ? (
                            <ChevronUp size={16} className="text-slate-400" />
                          ) : (
                            <ChevronDown size={16} className="text-slate-400" />
                          )}
                          #{ticket.id}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{ticket.title}</td>
                        <td className="px-4 py-3">{getStatusBadge(ticket.status)}</td>
                        <td className="px-4 py-3 capitalize text-slate-600">{ticket.priority}</td>
                        {reportType === 'developer' && (
                          <td className="px-4 py-3 text-slate-600">
                            {users.find(u => u.id === ticket.clientId)?.name}
                          </td>
                        )}
                        {(reportType === 'client' || reportType === 'developer') && (
                          <td className="px-4 py-3 text-slate-600">
                            {projects.find(p => p.id === ticket.projectId)?.name || '-'}
                          </td>
                        )}
                        {(reportType === 'client' || reportType === 'project') && (
                          <td className="px-4 py-3 text-slate-600">
                            {(ticket.assignedDeveloperIds || []).length > 0 ? (
                              users
                                .filter(u => (ticket.assignedDeveloperIds || []).includes(u.id))
                                .map(a => a.name)
                                .join(', ')
                            ) : (
                              <span className="italic text-slate-400">Unassigned</span>
                            )}
                          </td>
                        )}
                        <td className="px-4 py-3 text-slate-600">
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {ticket.isArchived ? 'Yes' : 'No'}
                        </td>
                      </tr>
                      {expandedTicketId === ticket.id && (
                        <tr className="bg-blue-50/50 border-b border-slate-200">
                          <td colSpan={9} className="px-6 py-4">
                            <div className="flex items-start gap-3">
                              <div className="mt-1 bg-blue-100 p-1.5 rounded-full text-blue-600 shrink-0">
                                <Sparkles size={16} />
                              </div>
                              <div className="flex-1">
                                <h5 className="text-sm font-bold text-slate-900 mb-1">AI Task Summary</h5>
                                {isGenerating[ticket.id] ? (
                                  <div className="flex items-center gap-2 text-sm text-slate-600 animate-pulse">
                                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                                    Generating summary...
                                  </div>
                                ) : (
                                  <div className="text-sm text-slate-700 leading-relaxed prose prose-sm max-w-none">
                                    {summaries[ticket.id]}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
