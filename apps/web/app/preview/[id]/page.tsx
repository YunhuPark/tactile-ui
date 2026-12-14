import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ITEMS, byId } from "@/lib/catalog";
import { PreviewClient } from "./preview-client";

export function generateStaticParams() {
  return ITEMS.map((i) => ({ id: i.id }));
}

// Next 16: params 는 Suspense 안에서 풀어야 정적 셸이 즉시 나간다.
export default function PreviewPage({ params }: PageProps<"/preview/[id]">) {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-white" />}>
      {params.then(({ id }) => (
        <Preview id={id} />
      ))}
    </Suspense>
  );
}

function Preview({ id }: { id: string }) {
  const item = byId(id);
  if (!item) notFound();
  return <PreviewClient id={item.id} />;
}
