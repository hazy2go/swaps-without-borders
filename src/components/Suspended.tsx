/** The offline state, printed the way a polling station would post it. */
export function Suspended({ title = "Polling suspended", children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="suspended" role="status">
      <span className="suspended__t">{title}</span>
      <p>{children}</p>
    </div>
  );
}
