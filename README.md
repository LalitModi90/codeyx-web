# Codeyx

Codeyx is a full-stack developer portfolio builder, activity aggregator, and analytics platform. It dynamically tracks and visualizes developer statistics across competitive programming platforms and GitHub to build a unified profile, rating leaderboard, and AI-powered resume builder.

---

## 🚀 Key Features

* **Unified Developer Portfolios**: Public, shareable profiles showcasing aggregated ratings, submission heatmaps, solved problems, and project contributions.
* **Multi-Platform Sync**: Integrates directly with platform statistics from:
  * **LeetCode**
  * **Codeforces**
  * **CodeChef**
  * **HackerRank**
  * **AtCoder**
  * **GitHub**
* **Weighted Global Leaderboard**: Ranks developers based on a comprehensive formula weighting Competitive Programming stats (70%), Development contributions (20%), and Community reputation (10%).
* **Interactive Coding Sheets**: Progress tracking for curated problem sets like Striver's A2Z DSA Sheet and NeetCode 150.
* **AI Resume Builder**: Generates formatted, ATS-optimized, or LaTeX resumes. Provides instant ATS score evaluation and automatic tailoring to specific job descriptions using Google Gemini.
* **AI Help Assistant**: Integrated support helper restricted to answer platform navigation and sync queries.
* **Chrome Extension Support**: Chrome Extension integration for background profile syncing.

---

## 🛠️ Tech Stack

### Frontend
* **Core**: Next.js (App Router), React, TypeScript
* **Styling**: Tailwind CSS
* **Auth**: Clerk Authentication

### Backend
* **Runtime & Framework**: Node.js, Express, TypeScript
* **Database**: MongoDB (via Mongoose), Redis (cache and queues)
* **Background Tasks**: BullMQ (handling platform statistics syncing)
* **AI Engine**: Google Gemini API

---

## ⚙️ Getting Started

### 1. Prerequisites
Ensure you have the following installed:
* [Node.js](https://nodejs.org/) (v18 or higher recommended)
* [MongoDB](https://www.mongodb.com/) (running instance)
* [Redis](https://redis.io/) (running instance)

### 2. Setup Configuration

#### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
3. Update the variables in `.env` with your API keys, database URIs, Redis server address, and Clerk credentials.
4. Install dependencies:
   ```bash
   npm install
   ```
5. Run the server in development mode:
   ```bash
   npm run dev
   ```

#### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```
3. Update the variables in `.env.local` with your Clerk credentials and backend API URL (`http://localhost:5005/api`).
4. Install dependencies:
   ```bash
   npm install
   ```
5. Run the frontend in development mode:
   ```bash
   npm run dev
   ```

---

## 📁 Repository Structure

```
├── backend/            # Express REST API, models, and scraping services
│   ├── src/
│   │   ├── controllers/ # Request handlers
│   │   ├── models/      # Mongoose MongoDB schemas
│   │   ├── routes/      # Express API route declarations
│   │   ├── services/    # Extractor modules for platforms (LeetCode, GitHub, etc.)
│   │   └── server.ts    # Main server entrypoint
├── frontend/           # Next.js web application
│   ├── src/
│   │   ├── app/         # Next.js pages and routing
│   │   ├── components/  # Shared React components
│   │   └── lib/         # API connection helpers
└── extension/          # Chrome Extension source files
```
