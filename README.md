# VoiceDoc India

A working hackathon prototype for a voice-first assistant that helps Indian users understand important messages, notices and bills without needing to type.

## What is included

- Voice input using the browser Web Speech API.
- Indian English, Hindi, Tamil, Telugu, Kannada and Malayalam speech locale choices.
- Text paste fallback.
- Text-document upload (`.txt`, `.md`, `.csv`, `.json`).
- Local demo analysis engine that works without an AI API key.
- Message classification for bank/KYC, electricity, school, insurance and government notices.
- Deadline extraction.
- Simple explanation and action checklist.
- Confirmation step before the checklist is shown.
- Read-aloud using browser speech synthesis.
- Noise/unclear speech fallback.
- Mixed-language detection notice.
- Responsive mobile-friendly UI.
- Docker and Docker Compose setup.

## Run without Docker

Requirements: Node.js 20+

```bash
npm install
npm start
```

Open:

`http://localhost:3000`

## Run with Docker

Requirements: Docker Desktop

```bash
docker compose up --build
```

Open:

`http://localhost:3000`

Stop it with:

```bash
docker compose down
```

## Environment variables

The app does not require an API key.

Optional:

```text
PORT=3000
AI_API_KEY=
```

Copy `.env.example` to `.env` only if you want to prepare for a future AI integration. The prototype starts even when `.env` does not exist.

## Browser note

Voice recognition depends on browser support and microphone permission. If recognition is unavailable, the complete demo still works using pasted text and sample messages.

## GitHub submission checklist

1. Create a public GitHub repository.
2. Upload all project files, including `docker-compose.yml`.
3. Do not upload `.env` or real API keys.
4. Confirm the repository has a clear README.
5. Run `docker compose up --build`.
6. Open `http://localhost:3000`.
7. Confirm the main VoiceDoc India screen appears instead of a default server page.
8. Test at least one sample message.
9. Test the voice button if your browser supports it.
10. Record the working prototype for the demo video.

## Important prototype limitation

This is intentionally a prototype. The current backend uses a local deterministic rules engine instead of a paid AI service, so it can run during judging without a secret key or external AI dependency. A full version can replace `/api/analyze` with an AI model while retaining the same user flow and confirmation safeguards.
