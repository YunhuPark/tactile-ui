"use client";

import type { ItemId } from "@/lib/catalog";
import { PhysicsProvider } from "@/lib/physics";
import { FramedContext } from "@/components/phone";
import { SCREENS } from "@/components/screens";

/** QR 로 여는 실기기 프리뷰: 목업 없이 화면 전체를 쓴다. */
export function PreviewClient({ id }: { id: ItemId }) {
  const Screen = SCREENS[id];
  return (
    <PhysicsProvider>
      <FramedContext.Provider value={false}>
        <div className="fixed inset-0 overscroll-none" style={{ ["--brand" as string]: "#3182F6" }}>
          <Screen />
        </div>
      </FramedContext.Provider>
    </PhysicsProvider>
  );
}
