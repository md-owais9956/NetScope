import { Panel } from "@/components/ui/Panel";

/**
 * Shown instead of traffic widgets until capture sessions exist. NetScope never
 * renders placeholder numbers: no data means no charts.
 */
export function CaptureEmptyState() {
  return (
    <Panel title="Traffic">
      <div className="flex flex-col items-start gap-3 py-6">
        <p className="text-sm text-ns-text">No capture data has been collected.</p>
        <p className="max-w-2xl text-sm text-ns-muted">
          Traffic statistics, protocol distribution, devices and alerts appear here once a capture session has run.
          Capture control (interface selection, start/stop, offline .pcap replay) is not part of this build yet. It
          arrives with the packet engine and backend integration milestones.
        </p>
        <ul className="list-inside list-disc text-xs text-ns-faint">
          <li>Milestone 2: packet engine, pcap file reader, protocol parsers</li>
          <li>Milestone 3: capture sessions controlled from the API</li>
          <li>Milestone 4: live traffic, packet explorer and protocol charts</li>
        </ul>
      </div>
    </Panel>
  );
}
