# Job Agent — Kshitij Sharma

A full-stack job hunting assistant: job suggestions, application tracker, and AI cover letter generator.

## Stack
- **Frontend**: React.js (CRA), React Router, Axios
- **Backend**: Node.js, Express
- **AI**: OpenAI GPT-3.5 (cover letter generation)
- **Deploy**: AWS Amplify

---

## Local Development

### Backend
```bash
cd backend
cp .env.example .env          # add your OPENAI_API_KEY
npm install
npm run dev                   # runs on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm start                     # runs on http://localhost:3000
```
The frontend proxies `/api/*` to `localhost:5000` automatically.

---

## AWS Amplify Deployment

### Backend (EC2 / Elastic Beanstalk / App Runner)
Amplify hosts static frontends. For the Node backend, deploy it separately:

**Option A — AWS App Runner (recommended)**
1. Push `backend/` to a separate repo or sub-folder
2. Create an App Runner service pointing to `backend/`
3. Set env var `OPENAI_API_KEY` in App Runner console
4. Note the App Runner URL (e.g. `https://xxxx.awsapprunner.com`)

**Option B — Elastic Beanstalk**
```bash
cd backend
eb init && eb create job-agent-backend
eb setenv OPENAI_API_KEY=your_key
```

### Frontend (Amplify Hosting)
1. Push this repo to GitHub
2. In AWS Amplify Console → New App → Host Web App → connect repo
3. Set build settings to use `amplify.yml`
4. Add environment variable: `REACT_APP_API_URL=https://your-backend-url`
5. Deploy

---

## Features
| Page | Description |
|------|-------------|
| Dashboard | Stats overview + recent applications |
| Job Suggestions | Curated jobs filtered by location/skill |
| Tracker | Add / edit / delete / update status of applications |
| Cover Letter | AI-generated cover letter using your profile |

## Preferred Locations
Mumbai · Navi Mumbai · Thane · Pune · Bangalore · Noida · Gurugram
