// RBAC-004: shown on the Dashboard while staff view as a client. Unstyled until P0-10 (D-061).
export function ViewAsBanner(props: { clientName: string; staffName: string }) {
  return (
    <div role="status">
      Viewing as {props.clientName} (read-only). Signed in as {props.staffName}.
    </div>
  );
}
