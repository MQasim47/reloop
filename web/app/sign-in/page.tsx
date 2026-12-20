import type { Metadata } from "next";
import { SignInView } from "./sign-in-view";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { next } = await searchParams;
  return <SignInView next={typeof next === "string" ? next : undefined} />;
}
