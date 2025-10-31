.PHONY: build-HandsonRegistrationCollectorFunction

build-HandsonRegistrationCollectorFunction:
	@echo "Building Lambda package..."
	@rm -rf .lambda-package
	@mkdir -p .lambda-package
	@echo "Building with Vite..."
	@npm run build
	@echo "Copying necessary files..."
	@cp -r dist .lambda-package/
	@cp -r prisma .lambda-package/
	@echo "Copying Prisma client..."
	@mkdir -p .lambda-package/node_modules/@prisma
	@mkdir -p .lambda-package/node_modules/.prisma
	@cp -r node_modules/@prisma/client .lambda-package/node_modules/@prisma/
	@cp -r node_modules/.prisma/client .lambda-package/node_modules/.prisma/
	@echo "Lambda package created in .lambda-package/"
	@du -sh .lambda-package/
	@echo "Copying to SAM build artifacts..."
	@cp -r .lambda-package/. $(ARTIFACTS_DIR)/
