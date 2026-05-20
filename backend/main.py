import os
import uuid
from pathlib import Path

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


load_dotenv()

app = FastAPI(title="AWS Polly Text-to-Speech API")

# Allow React frontend to call this backend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
AUDIO_DIR = BASE_DIR / "audio"
AUDIO_DIR.mkdir(exist_ok=True)

app.mount("/audio", StaticFiles(directory=AUDIO_DIR), name="audio")


class SpeechRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3000)
    voice_id: str = "Joanna"
    engine: str = "neural"


@app.get("/")
def home():
    return {"message": "AWS Polly Text-to-Speech backend is running"}


@app.post("/api/synthesize")
def synthesize_speech(request: SpeechRequest):
    clean_text = request.text.strip()

    if not clean_text:
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    try:
        polly = boto3.client(
            "polly",
            region_name=os.getenv("AWS_REGION", "ap-southeast-1"),
        )

        response = polly.synthesize_speech(
            Text=clean_text,
            OutputFormat="mp3",
            VoiceId=request.voice_id,
            Engine=request.engine,
        )

        if "AudioStream" not in response:
            raise HTTPException(
                status_code=500,
                detail="No audio stream returned from Amazon Polly.",
            )

        filename = f"{uuid.uuid4()}.mp3"
        file_path = AUDIO_DIR / filename

        with open(file_path, "wb") as audio_file:
            audio_file.write(response["AudioStream"].read())

        return {
            "message": "Speech generated successfully.",
            "audio_url": f"http://localhost:8000/audio/{filename}",
        }

    except (BotoCoreError, ClientError) as error:
        raise HTTPException(
            status_code=500,
            detail=f"AWS Polly error: {str(error)}",
        )
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected server error: {str(error)}",
        )