/** Loading placeholder shaped like a page. Shimmer is disabled under reduced motion. */
export function PageSkeleton() {
  return (
    <div className="page" role="status" aria-busy="true" aria-label="Loading">
      <div className="skel" style={{ height: 44, width: "40%" }} />
      <div className="skel" style={{ height: 18, width: "25%" }} />
      <div className="skel" style={{ height: 220 }} />
      <div className="skel" style={{ height: 140 }} />
    </div>
  );
}
