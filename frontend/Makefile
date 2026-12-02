.PHONY: build up down shell lint r-build logs

build:
	docker compose up --build

up:
	docker compose up --abort-on-container-failure      

down:
	docker compose down

shell:
	docker compose exec api /bin/bash

test:
	docker compose run --rm react-app npm test

lint:
	docker compose run --rm react-app npm run lint

r-build:
	docker compose run --rm react-app npm run build

logs:
	docker compose logs -f api
