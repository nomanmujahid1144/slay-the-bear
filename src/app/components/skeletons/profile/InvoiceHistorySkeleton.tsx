// src/app/components/skeletons/profile/InvoiceHistorySkeleton.tsx
// Loading state for Billing → Invoice History.
// Mirrors InvoiceHistory (3 summary boxes + invoice table) and reuses the
// same stg-invoice-* classes, so spacing and breakpoints match the real page.

import { Bone } from '../education/Bone';
import { TgTableSkeleton } from '../tables/TableSkeleton';

export function InvoiceHistorySkeleton() {
    return (
        <div aria-busy="true" aria-live="polite">
            <span className="sr-only">Loading invoices</span>

            {/* ── Summary stats ────────────────────────────────── */}
            <div className="stg-invoice-stats">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="stg-invoice-stat">
                        <Bone className="w-24 h-3" />
                        <Bone className="w-20 h-5" />
                    </div>
                ))}
            </div>

            {/* ── Table ────────────────────────────────────────── */}
            <div className="stg-invoice-table-wrap">
                <div className="min-w-[640px]">
                    <TgTableSkeleton rows={4} cols={6} />
                </div>
            </div>
        </div>
    );
}