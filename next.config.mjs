/** @type {import('next').NextConfig} */
const nextConfig = {
  // AWS Lambda 배포용: 빌드 결과를 필요한 파일만 담은 자체 실행 서버로 만든다.
  // 산출물: .next/standalone/server.js (+ .next/static, public 을 함께 복사해야 함)
  // → template.yaml의 WebFunction(Makefile 빌드)이 이 폴더를 zip으로 묶는다.
  output: "standalone",
  // 빌드 시 lint도 검사한다 (통과 상태를 유지하기 위한 명시적 설정)
  eslint: { ignoreDuringBuilds: false },
  // X-Powered-By 헤더 제거
  poweredByHeader: false,
  // 최소한의 보안 헤더 (CSP는 인라인 스타일/next-auth 때문에 별도 작업 필요)
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
