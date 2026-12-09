import { PROPOSAL_WATERMARK, siteConfig } from '../../config/site';

export default function WatermarkOverlay() {
  return (
    <>
      {/* The on-screen marker lives in the sticky header strip (see Header) so it never covers content. */}
      {/* Print-only header */}
      <div
        aria-hidden="true"
        className="hidden print:block fixed inset-x-0 top-0 text-center py-2 text-xs font-bold text-gray-600 border-b border-gray-300"
      >
        {siteConfig.name.ar} — {PROPOSAL_WATERMARK}
      </div>
    </>
  );
}
