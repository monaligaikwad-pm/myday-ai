
import os
os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"

import secrets
from pathlib import Path
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse
from google_auth_oauthlib.flow import Flow
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request as GoogleAuthRequest
from googleapiclient.discovery import build
from dotenv import load_dotenv


# Load Google credentials from backend/.env
load_dotenv(Path(__file__).resolve().parent / ".env")

router = APIRouter()

# Read-only access to Google Calendar events
SCOPES = [
    "https://www.googleapis.com/auth/calendar.events.readonly"
]

# Google OAuth configuration
REDIRECT_URI = "http://localhost:8001/auth/google/callback"

# Store authorised credentials locally
TOKEN_FILE = Path(__file__).resolve().parent / "token.json"


def create_google_flow(state=None):
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET")

    if not client_id or not client_secret:
        raise HTTPException(
            status_code=500,
            detail="Google credentials are missing from backend/.env"
        )

    client_config = {
        "web": {
            "client_id": client_id,
            "client_secret": client_secret,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [REDIRECT_URI]
        }
    }

    flow = Flow.from_client_config(
        client_config,
        scopes=SCOPES,
        state=state
    )

    flow.redirect_uri = REDIRECT_URI

    return flow


# Google OAuth login
@router.get("/auth/google/login")
def google_login():
    state = secrets.token_urlsafe(32)

    flow = create_google_flow(state=state)

    authorization_url, _ = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent"
    )

    code_verifier = flow.code_verifier

    response = RedirectResponse(authorization_url)

    response.set_cookie(
        key="google_oauth_state",
        value=state,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=600
    )

    response.set_cookie(
        key="google_oauth_code_verifier",
        value=code_verifier,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=600
    )

    return response


# Google OAuth callback
@router.get("/auth/google/callback")
def google_callback(request: Request):
    saved_state = request.cookies.get("google_oauth_state")
    returned_state = request.query_params.get("state")

    saved_verifier = request.cookies.get("google_oauth_code_verifier")

    if not saved_state or saved_state != returned_state:
        raise HTTPException(
            status_code=400,
            detail="Invalid OAuth state. Please try signing in again."
        )

    if not saved_verifier:
        raise HTTPException(
            status_code=400,
            detail="Missing OAuth verification code. Please try again."
        )

    flow = create_google_flow(state=saved_state)
    flow.code_verifier = saved_verifier

    try:
        flow.fetch_token(authorization_response=str(request.url))

    except Exception as error:
        print(
            f"Google token exchange failed: "
            f"{type(error).__name__}: {error}",
            flush=True
        )

        raise HTTPException(
            status_code=400,
            detail="Google authorisation failed. Check backend logs."
        )

    credentials = flow.credentials

    TOKEN_FILE.write_text(
        credentials.to_json(),
        encoding="utf-8"
    )

    redirect_response = RedirectResponse(
        url="http://localhost:5173",
        status_code=303
    )

    redirect_response.delete_cookie("google_oauth_state")
    redirect_response.delete_cookie("google_oauth_code_verifier")

    return redirect_response


# Create an authenticated Google Calendar connection
def get_calendar_service():
    if not TOKEN_FILE.exists():
        raise HTTPException(
            status_code=401,
            detail="Google Calendar is not connected."
        )

    credentials = Credentials.from_authorized_user_file(
        str(TOKEN_FILE),
        SCOPES
    )

    # Refresh expired credentials when possible
    if credentials.expired and credentials.refresh_token:
        try:
            credentials.refresh(GoogleAuthRequest())

            TOKEN_FILE.write_text(
                credentials.to_json(),
                encoding="utf-8"
            )

        except Exception as error:
            print(
                f"Google token refresh failed: "
                f"{type(error).__name__}: {error}",
                flush=True
            )

            raise HTTPException(
                status_code=401,
                detail="Google session expired. Please reconnect."
            )

    if not credentials.valid:
        raise HTTPException(
            status_code=401,
            detail="Google credentials are invalid. Please reconnect."
        )

    service = build(
        "calendar",
        "v3",
        credentials=credentials,
        cache_discovery=False
    )

    return service


# Retrieve the next 10 upcoming Google Calendar events
@router.get("/calendar/events")
def get_calendar_events():
    try:
        service = get_calendar_service()

        now = datetime.now(timezone.utc).isoformat()

        events_result = service.events().list(
            calendarId="primary",
            timeMin=now,
            maxResults=10,
            singleEvents=True,
            orderBy="startTime"
        ).execute()

        events = events_result.get("items", [])

        return {
            "connected": True,
            "total_events": len(events),
            "events": [
                {
                    "id": event.get("id"),
                    "summary": event.get("summary", "Untitled event"),
                    "start": event.get("start", {}).get(
                        "dateTime",
                        event.get("start", {}).get("date")
                    ),
                    "end": event.get("end", {}).get(
                        "dateTime",
                        event.get("end", {}).get("date")
                    )
                }
                for event in events
            ]
        }

    except HTTPException:
        raise

    except Exception as error:
        print(
            f"Calendar retrieval failed: "
            f"{type(error).__name__}: {error}",
            flush=True
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve Google Calendar events."
        )
