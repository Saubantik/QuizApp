# QuizApp Known Limitations

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

1. **Code-Based Questions**: Code-based questions support syntax display and deterministic answer grading without executing untrusted user-submitted code on the application server. To add live code execution, connect an isolated sandbox such as Judge0.
2. **Browser-Based Examination Proctoring**: QuizApp enforces server-authoritative deadlines, randomized question/option order, attempt limits, and unpublished result isolation, and intentionally avoids invasive webcam/microphone surveillance. Browser-based exams cannot be guaranteed 100% cheat-proof without physical proctoring.
3. **Optional External Services**:
   - **Redis Distributed Rate Limiting** (`src/lib/auth/rate-limit.ts`): Active automatically when `REDIS_URL` is set; gracefully falls back to in-memory rate limiting when Redis is unavailable.
   - **Optional AI Assistant** (`src/lib/assistant/engine.ts`): Supports Ollama (`AI_PROVIDER=ollama`) and OpenAI-compatible APIs (`AI_PROVIDER=openai`); defaults to the offline deterministic local engine when unset.
   - **Real-Time Multiplayer** (`server/realtime.ts`): Run `npm run realtime:dev` alongside `npm run dev` (or `npm run start`) to enable live Socket.IO rooms at `/user/multiplayer`.
