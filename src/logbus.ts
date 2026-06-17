interface LogLine { id: number; ts: number; level: string; scope: string; message: string; }

const buf: LogLine[] = [];
let seq = 0;

export function log(level: string, scope: string, message: string): void {
  seq += 1;
  buf.unshift({ id: seq, ts: Date.now(), level, scope, message });
  if (buf.length > 600) buf.length = 600;
}

export function recent(after = 0, limit = 300): LogLine[] {
  return buf.filter((x) => x.id > after).slice(0, limit);
}
