import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://tactile-ui-gules.vercel.app"),
  // 메신저·SNS 에 주소를 붙였을 때 보이는 카드. 그림은 app/opengraph-image.png
  openGraph: { type: "website", locale: "ko_KR", siteName: "Tactile" },
  twitter: { card: "summary_large_image" },
  title: "Tactile — 글로 적으면 손맛 있는 앱 화면이 나옵니다",
  description: "코딩을 몰라도 아이디어 몇 줄이나 화면 캡처 한 장으로, 실제 앱처럼 눌러 볼 수 있는 첫 화면과 AI 코딩 도구에 넘길 코드를 만듭니다. 무료 오픈소스.",
  // 아이폰 「홈 화면에 추가」: 주소창 없이 앱처럼 열린다 (안드로이드는 app/manifest.ts)
  appleWebApp: { capable: true, title: "Tactile", statusBarStyle: "default" },
  icons: { apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
