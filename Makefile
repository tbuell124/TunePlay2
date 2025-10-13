.PHONY: bootstrap start ios android reset-ios

bootstrap:
	npm ci
	npm run ios:bootstrap

start:
	npm run start

ios:
	npm run ios

android:
	npm run android

reset-ios:
	npm run ios:reset
