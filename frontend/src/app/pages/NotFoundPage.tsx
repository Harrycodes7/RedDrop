import { useNavigate } from 'react-router';
import { AlertTriangle, ArrowLeft, Droplet } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10 text-slate-800 dark:bg-[#0B1220] dark:text-gray-200">
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-500">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold">Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-gray-400">
          The route you requested does not exist. Use one of the actions below.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-500 px-4 text-sm font-medium text-white hover:bg-red-600"
          >
            <Droplet className="h-4 w-4" />
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
