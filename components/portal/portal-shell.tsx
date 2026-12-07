import { SetfHeader } from "./setf-header";

type PortalShellProps = {
  children: React.ReactNode;
  locale: string;
  pathname: string;
};

export function PortalShell({ children, locale, pathname }: PortalShellProps) {
  return (
    <div className="setf-portal" data-setf-portal>
      <SetfHeader locale={locale} pathname={pathname} />
      {children}
    </div>
  );
}
