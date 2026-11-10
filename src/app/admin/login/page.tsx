import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { callbackUrl?: string };
}) {
  return <LoginForm callbackUrl={searchParams.callbackUrl || "/admin"} />;
}
