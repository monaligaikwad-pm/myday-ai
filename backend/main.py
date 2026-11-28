from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.google_calendar import router as google_calendar_router

app = FastAPI(
    title="MyDay AI",
    description="Your personal AI-powered daily assistant",
    version="1.0.0"
)

# Allow the React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Google Calendar routes
app.include_router(google_calendar_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to MyDay AI!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "MyDay AI"
    }