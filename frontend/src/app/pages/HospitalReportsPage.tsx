import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { BarChart, Bar, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, Activity, Calendar, CheckCircle, Droplet, Users } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { auth, reports, HospitalReportResponse } from '../../services/api';

const MONTHS = [
  { value: 1, label: 'Jan' },
  { value: 2, label: 'Feb' },
  { value: 3, label: 'Mar' },
  { value: 4, label: 'Apr' },
  { value: 5, label: 'May' },
  { value: 6, label: 'Jun' },
  { value: 7, label: 'Jul' },
  { value: 8, label: 'Aug' },
  { value: 9, label: 'Sep' },
  { value: 10, label: 'Oct' },
  { value: 11, label: 'Nov' },
  { value: 12, label: 'Dec' },
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 4 }, (_, index) => currentYear - index);

export default function HospitalReportsPage() {
  const navigate = useNavigate();
  const [month, setMonth] = useState<number>(new Date().getMonth() + 1);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [reportData, setReportData] = useState<HospitalReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    const currentUser = auth.getUser();
    if (!currentUser) {
      navigate('/login');
      return;
    }
    if (currentUser.role !== 'hospital') {
      navigate('/hospital');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await reports.get(month, year);
      setReportData(response as HospitalReportResponse);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch reports';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [month, year, navigate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const stats = useMemo(
    () => [
      {
        title: 'Total Blood Collected',
        value: reportData?.totalBloodCollected ?? 0,
        icon: Droplet,
      },
      {
        title: 'Total Events Conducted',
        value: reportData?.totalEventsConducted ?? 0,
        icon: Calendar,
      },
      {
        title: 'Total Donors Registered',
        value: reportData?.totalDonorsRegistered ?? 0,
        icon: Users,
      },
      {
        title: 'Completed Requests',
        value: reportData?.completedRequests ?? 0,
        icon: CheckCircle,
      },
    ],
    [reportData]
  );

  const requestComparison = [
    { label: 'Pending', value: reportData?.pendingRequests ?? 0 },
    { label: 'Completed', value: reportData?.completedRequests ?? 0 },
  ];

  const handleDownloadPDF = async () => {
    const element = document.getElementById('report-content');
    if (!element) return;

    const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#ffffff' });
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgWidth = 210;
    const pageHeight = 295;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    const selectedMonth = MONTHS.find((item) => item.value === month)?.label || String(month);
    pdf.save(`hospital-report-${selectedMonth}-${year}.pdf`);
  };

  return (
    <div className="app-shell min-h-screen bg-slate-50 px-6 py-6 text-slate-800 dark:bg-[#0B1220] dark:text-gray-200">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/hospital')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold">Hospital Reports</h1>
              <p className="text-sm text-slate-500 dark:text-gray-400">Hospital-specific report view with month/year filters</p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Month</label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="h-10 rounded-lg border border-gray-300 bg-white px-4 text-slate-800 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              >
                {MONTHS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Year</label>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="h-10 rounded-lg border border-gray-300 bg-white px-4 text-slate-800 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              >
                {YEARS.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={loadReports}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-red-500 px-4 text-sm font-medium text-white hover:bg-red-600"
            >
              Apply Filter
            </button>
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-red-500 px-4 text-sm font-medium text-white hover:bg-red-600"
            >
              Download PDF
            </button>
          </div>
        </div>

        <div id="report-content" className="space-y-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {stats.map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <p className="text-2xl font-bold">{isLoading ? '...' : item.value}</p>
                <p className="text-sm text-slate-500 dark:text-gray-400">{item.title}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-4 flex items-center gap-2">
                <Activity className="h-5 w-5 text-red-500" />
                <h2 className="text-lg font-semibold">Pending vs Completed Requests</h2>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={requestComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d8" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#ef4444" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-4 flex items-center gap-2">
                <Droplet className="h-5 w-5 text-red-500" />
                <h2 className="text-lg font-semibold">Monthly Donation Trend</h2>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={reportData?.monthlyTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d8" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="donations" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
