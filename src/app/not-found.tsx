import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { QuickLinks } from "@/components/system/quick-links";
import { SpecialPageShell } from "@/components/system/special-page-shell";

export const metadata: Metadata = { title: "页面不存在" };

/**
 * Root 404 for paths that match no route at all. It sits above the locale
 * provider, so the copy is plain and the action points at the app root.
 */
export default function NotFound() {
  return (
    <SpecialPageShell>
      <div className="flex w-full max-w-md flex-col items-center">
        <ErrorState
          code="404"
          title="页面不存在"
          description="您访问的页面不存在或已被移除。"
          className="min-h-0 py-6"
          actions={
            <Button asChild>
              <Link href="/">返回首页</Link>
            </Button>
          }
        />
        <QuickLinks />
      </div>
    </SpecialPageShell>
  );
}
