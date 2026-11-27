.PHONY: build up down shell logs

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

logs:
	docker compose logs -f api
