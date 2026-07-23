# Retainly

A subscription leak detector — automatically discovers recurring
subscriptions from bank statements and Gmail, flags price hikes, and
sends renewal reminders before a charge goes through.

This repo contains both halves of the app:

```
Retainly/
├── frontend/   React 18 + Vite single-page app
└── backend/    Spring Boot 4 REST API + MySQL
```

## Running it locally

**Backend** (needs a local MySQL instance):

```
cd backend
cp src/main/resources/application.properties.example src/main/resources/application.properties
# fill in your DB credentials, JWT secret, Google OAuth + Gmail SMTP creds
./mvnw spring-boot:run
```

Runs on `http://localhost:8080`.

**Frontend**:

```
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173` and expects the backend at
`http://localhost:8080/api` (see `frontend/.env`, gitignored).

See `frontend/README.md` for more on the frontend's structure.
