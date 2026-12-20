// The variables the adapters read (PB-10). Passed in so tests can use their own values.
export type Source = Record<string, string | undefined>;

/** A variable left empty counts as unset, as in the Platform's env validation. */
export function read(source: Source, name: string): string | undefined {
  return source[name] === '' ? undefined : source[name];
}

/** ADP-001: the driver of a channel is chosen by env. Only the listed drivers are built. */
export function requireDriver(source: Source, name: string, built: string): void {
  const value = read(source, name);
  if (value === built) return;
  const problem = value === undefined ? 'is not set' : 'selects a driver that is not built yet';
  throw new Error(`${name} ${problem}. Use ${name}=${built}.`);
}
