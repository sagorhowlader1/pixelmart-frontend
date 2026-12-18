import type { ReactNode } from "react";

import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface ApplicationShellProps {
  children: ReactNode;
}

export function ApplicationShell({ children }: ApplicationShellProps): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
