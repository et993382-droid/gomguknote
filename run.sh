#!/bin/bash
# Lambda Web Adapter 가 실행하는 시작 스크립트.
# Next.js standalone 서버(.next/standalone/server.js)를 Lambda 안에서 띄운다.
set -e

# Next.js 가 런타임에 쓰는 캐시 디렉터리 (Lambda 의 /var/task 는 읽기 전용)
[ -d /tmp/cache ] || mkdir -p /tmp/cache

HOSTNAME=0.0.0.0 exec node server.js
