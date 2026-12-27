# `sam build` 가 실행하는 빌드 정의 (Docker 불필요 — 로컬 Node/npm 사용).
#
#   sam build   →   make build-WebFunction
#
# 결과물(.aws-sam/build/WebFunction)에는 Next.js standalone 서버가 통째로 들어간다:
#   server.js, .next/ (static 포함), node_modules/, run.sh
#
# Next.js 버전을 올리거나 코드를 바꾸면 그냥 `sam build` 를 다시 실행하면 된다.

NPM ?= npm
NEXT := .next

.PHONY: build-WebFunction build-local clean

build-WebFunction: node_modules
	$(NPM) run build
	rm -rf $(ARTIFACTS_DIR)
	mkdir -p $(ARTIFACTS_DIR)
	cp -R $(NEXT)/standalone/. $(ARTIFACTS_DIR)/
	mkdir -p $(ARTIFACTS_DIR)/.next
	cp -R $(NEXT)/static $(ARTIFACTS_DIR)/.next/static
	if [ -d public ]; then cp -R public $(ARTIFACTS_DIR)/public; fi
	# Next 가 standalone 에 복사해 넣는 .env 는 배포 패키지에서 제외 (비밀값은 Lambda 환경변수로만)
	rm -f $(ARTIFACTS_DIR)/.env $(ARTIFACTS_DIR)/.env.*
	cp run.sh $(ARTIFACTS_DIR)/run.sh
	chmod 755 $(ARTIFACTS_DIR)/run.sh
	@echo "빌드 완료: $(ARTIFACTS_DIR)"

# 로컬에서 서버만 띄워 보고 싶을 때 (DynamoDB Local 등과 함께)
build-local:
	$(NPM) run build

node_modules: package.json package-lock.json
	$(NPM) ci --no-audit --no-fund

clean:
	rm -rf $(NEXT) .aws-sam
