// RBAC-004: shown on the Dashboard while staff view as a client (amber bar, 02 section 4).
export function ViewAsBanner(props: { clientName: string; staffName: string }) {
  return (
    <div
      role="status"
      className="sticky top-0 z-50 bg-banner px-4 py-2 text-center text-sm font-medium text-banner-foreground"
    >
      Viewing as {props.clientName} (read-only). Signed in as {props.staffName}.
    </div>
  );
}
