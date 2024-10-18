.PHONY: install dev build test typecheck benchmark

install:
	npm install --no-package-lock

dev:
	npm run dev

build:
	npm run build

typecheck:
	npm run typecheck

test:
	npm test

benchmark:
	npm run benchmark
