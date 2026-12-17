import { DevDocs } from "@/components/dev-docs";
import { TopBar } from "@/components/top-bar";

export const metadata = { title: "개발자용 — Tactile" };

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-white text-[#191F28]">
      <div className="sticky top-0 z-10">
        <TopBar active="docs" />
      </div>
      <DevDocs />
    </div>
  );
}
