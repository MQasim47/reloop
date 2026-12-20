import Link from "next/link";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <Link href="/sign-in" className="text-copper-fg underline">Sign in</Link>
    </main>
  );
}
