// Normalizes a scanned or manually entered serial number for storage and lookup.
export function formatSerial(serial: string): string {
  return serial.trim().toUpperCase();
}
