"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      // 서버(auth.ts)가 던진 코드: LOGIN_RATE_LIMITED:<남은 분>
      if (res.error.startsWith("LOGIN_RATE_LIMITED")) {
        const minutes = res.error.split(":")[1];
        setErr(
          `로그인 시도가 너무 많습니다. ${minutes ? `${minutes}분 ` : ""}후에 다시 시도해 주세요.`,
        );
      } else if (res.error === "LOGIN_UNAVAILABLE") {
        setErr("지금은 로그인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
      } else {
        setErr("이메일 또는 비밀번호가 올바르지 않습니다.");
      }
    } else {
      router.push(callbackUrl);
      router.refresh();
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-20">
      <h1 className="text-2xl font-bold mb-6 text-center">관리자 로그인</h1>
      <form
        onSubmit={submit}
        className="space-y-4 bg-white p-6 rounded-2xl border border-gomguk-200"
      >
        <div>
          <label className="block text-sm font-medium mb-1">이메일</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-lg border border-gomguk-200"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">비밀번호</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-lg border border-gomguk-200"
          />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full px-4 py-2 rounded-lg bg-gomguk-500 text-white hover:bg-gomguk-600 disabled:opacity-50"
        >
          {loading ? "로그인 중..." : "로그인"}
        </button>
      </form>
    </div>
  );
}
