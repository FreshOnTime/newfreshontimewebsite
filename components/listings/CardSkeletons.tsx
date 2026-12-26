export default function CardSkeletons({ count = 8 }: { count?: number }) {
  return <div className="fpl-grid fpl-skeletons" role="status">
    <span className="sr-only">Loading results…</span>
    {Array.from({ length: count }, (_, i) => <div className="fpl-skeleton" key={i} aria-hidden="true"><div /><span /><span /><span /></div>)}
  </div>;
}
