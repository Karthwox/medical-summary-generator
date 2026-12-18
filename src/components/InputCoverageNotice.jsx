import { AlertCircle } from 'lucide-react';

export function InputCoverageNotice({ notices = [] }) {
    if (notices.length === 0) return null;

    return (
        <aside role="status" className="my-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <h3 className="mb-2 flex items-center gap-2 font-semibold">
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                Input coverage
            </h3>
            <ul className="list-disc space-y-2 pl-5">
                {notices.map((notice, index) => <li key={index}>{notice}</li>)}
            </ul>
        </aside>
    );
}
