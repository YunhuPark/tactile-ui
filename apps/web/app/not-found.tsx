import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#F7F8FA] px-6 text-center text-[#191F28]">
      <div>
        <p className="text-[14px] font-semibold text-[#1B64DA]">404</p>
        <h1 className="mt-2 text-[26px] font-extrabold">찾는 페이지가 없어요</h1>
        <p className="mt-2 text-[15px] text-black/60">주소가 바뀌었거나 잘못 입력됐을 수 있어요.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-[15px] font-bold">
          <Link href="/" className="rounded-xl bg-[#1F6FE5] px-5 py-3 text-white hover:bg-[#1B5FCB]">
            처음으로
          </Link>
          <Link href="/explore" className="rounded-xl bg-black/[.05] px-5 py-3 hover:bg-black/[.08]">
            예시 앱 보기
          </Link>
        </div>
      </div>
    </div>
  );
}
