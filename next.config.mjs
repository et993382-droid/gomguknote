/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lint는 코드 품질에서 별도로 관리; 빌드가 lint 경고로 멈추지 않도록 함
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
