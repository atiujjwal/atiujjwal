// Screen specs 1: no access shows a 403 page, never a blank page.
export default function Forbidden() {
  return (
    <main>
      <h1>You don&apos;t have access</h1>
      <p>Ask your admin</p>
    </main>
  );
}
