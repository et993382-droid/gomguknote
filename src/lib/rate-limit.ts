// 간단한 메모리 기반 rate limit (서버 인스턴스 단위).
//
// 용도: 관리자 로그인 브루트포스 방어.
// 한계: 서버리스 환경(Lambda)에서는 인스턴스(컨테이너)마다 따로 세므로,
//       공격자가 여러 인스턴스로 분산되면 세는 값이 최대 "동시 컨테이너 수 × 제한"까지 벌어진다.
//       여러 기기에서 동시에 대량 시도하는 상황을 완전히 막지는 못하지만,
//       한 세션에서 비밀번호를 반복 입력하는 흔한 공격은 충분히 늦춘다.
//       (더 강한 방어가 필요하면 Upstash Redis 같은 외부 저장소로 옮기면 된다.)

type Bucket = {
  count: number; // 현재 윈도우에서 실패한 횟수
  windowStart: number; // 윈도우 시작 시각
  blockedUntil: number; // 이 시각까지 차단
};

export interface RateLimitOptions {
  limit: number; // 윈도우당 최대 실패 횟수
  windowMs: number; // 윈도우 길이
  blockMs: number; // 초과 시 차단 시간
}

export interface RateLimitState {
  allowed: boolean;
  retryAfterMs: number;
  remaining: number;
}

const MAX_KEYS = 5000;

// dev HMR에서 모듈이 다시 로드돼도 카운터가 유지되도록 globalThis에 보관
const globalForRateLimit = globalThis as unknown as {
  __gomguknoteRateLimit?: Map<string, Bucket>;
};

const buckets: Map<string, Bucket> =
  globalForRateLimit.__gomguknoteRateLimit ?? new Map<string, Bucket>();
globalForRateLimit.__gomguknoteRateLimit = buckets;

function prune(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, bucket] of buckets) {
    const stale =
      bucket.blockedUntil < now && now - bucket.windowStart > 60 * 60 * 1000;
    if (stale) buckets.delete(key);
  }
}

// 시도를 "하기 전"에 호출: 지금 허용되는지 확인
export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): RateLimitState {
  const now = Date.now();
  prune(now);

  const bucket = buckets.get(key);
  if (!bucket) return { allowed: true, retryAfterMs: 0, remaining: options.limit };

  if (bucket.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterMs: bucket.blockedUntil - now,
      remaining: 0,
    };
  }

  if (now - bucket.windowStart > options.windowMs) {
    buckets.delete(key);
    return { allowed: true, retryAfterMs: 0, remaining: options.limit };
  }

  return {
    allowed: true,
    retryAfterMs: 0,
    remaining: Math.max(0, options.limit - bucket.count),
  };
}

// 실패했을 때 호출: 횟수를 세고, 제한을 넘으면 차단 시작
export function recordFailure(
  key: string,
  options: RateLimitOptions,
): RateLimitState {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now - bucket.windowStart > options.windowMs) {
    buckets.set(key, { count: 1, windowStart: now, blockedUntil: 0 });
    return {
      allowed: true,
      retryAfterMs: 0,
      remaining: options.limit - 1,
    };
  }

  bucket.count += 1;
  if (bucket.count >= options.limit) {
    bucket.blockedUntil = now + options.blockMs;
    return { allowed: false, retryAfterMs: options.blockMs, remaining: 0 };
  }

  return {
    allowed: true,
    retryAfterMs: 0,
    remaining: Math.max(0, options.limit - bucket.count),
  };
}

// 로그인 성공 시 호출: 카운터 초기화
export function resetRateLimit(key: string) {
  buckets.delete(key);
}
