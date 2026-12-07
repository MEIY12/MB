/** Lockup cropped from dashboard comp reference. */
export function SetfPortalLogo() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static asset; avoids image optimizer flash
    <img
      src="/setf/dashboard/portal-logo.png"
      alt="Southeast Toyota Finance"
      width={186}
      height={36}
      className="setf-portal-logo__img"
      decoding="sync"
      fetchPriority="high"
    />
  );
}
