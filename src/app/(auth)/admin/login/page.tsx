import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { callbackUrl?: string };
}) {
  // 오픈 리다이렉트 방지: 사이트 내부 경로만 callbackUrl로 인정
  const raw = searchParams.callbackUrl ?? "";
  const callbackUrl = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/admin";
  return <LoginForm callbackUrl={callbackUrl} />;
}
