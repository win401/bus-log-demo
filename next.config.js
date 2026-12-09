/** 외부 API·서버 함수 없이 배포되는 공개 체험 전용 정적 사이트. */
module.exports = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
};
