/** Placeholder with the same silhouette as the screens it stands in for, so nothing jumps when content arrives. */
export default function ScreenSkeleton() {
  return (
    <div className="pt-safe space-y-6 px-6" role="status" aria-label="Loading">
      <div className="skeleton h-9 w-40" />
      <div className="skeleton h-3 w-24" />
      <div className="skeleton h-44 w-full !rounded-[20px]" />
      <div className="skeleton h-24 w-full !rounded-[20px]" />
      <div className="skeleton h-40 w-full !rounded-[20px]" />
    </div>
  );
}
