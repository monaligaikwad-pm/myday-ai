from fastapi import FastAPI
from backend.google_calendar import router as google_calendar_router

app = FastAPI(
    title="MyDay AI",
    description="Your personal AI-powered daily assistant",
    version="1.0.0"
)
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
    
    