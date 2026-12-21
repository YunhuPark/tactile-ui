import type { MetadataRoute } from "next";

/** 폰에서 「홈 화면에 추가」하면 주소창 없이 앱처럼 열린다. 예시 화면을 진짜 손가락으로 만져 보는 용도 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tactile — 손맛 있는 앱 화면",
    short_name: "Tactile",
    description: "분야별 예시 앱을 폰에서 직접 밀고, 끌고, 꾹 눌러 보세요.",
    start_url: "/explore",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
