from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session

from .database import create_db_and_tables, engine
from .routers import chat, employees, posts, projects, regions, tasks
from . import auth
from .seed import seed_data
from .config import get_settings

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    with Session(engine) as session:
        seed_data(session)
    yield


app = FastAPI(
    title="Roster API",
    description="Employee management, community projects, and team chat.",
    version="1.0.0",
    lifespan=lifespan,
)

# Dev-friendly CORS. Tighten allow_origins to your deployed frontend URL(s)
# before shipping this to production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],#"https://roster-employee-app-nu.vercel.app/", "http://localhost:5173/"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(employees.router)
app.include_router(regions.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(posts.router)
app.include_router(chat.router)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}
