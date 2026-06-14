# Contributing to Codeyx

Thank you for your interest in contributing to Codeyx! We welcome improvements, bug fixes, and cleanups.

To ensure high code quality and smooth cooperation, please adhere to the following guidelines.

---

## 🗺️ How to Contribute

### 1. Code Branching & Pull Requests
* Always create a new branch for your feature or fix from `main`:
  ```bash
  git checkout -b feature/your-feature-name
  ```
* Write descriptive commit messages following the [Conventional Commits](https://www.conventionalcommits.org/) standard (e.g., `feat: add Codechef sync support`, `fix: handle Leetcode scraper timeout`).
* Open a Pull Request targeting `main`. Include a detailed description of the changes, screenshots of UI updates (if applicable), and steps taken to test your implementation.

### 2. Code Standards & Style Guide
* **TypeScript & JavaScript**: 
  * Enforce strict type definitions; avoid the use of `any` types.
  * Standardize file and folder names using **kebab-case** (e.g., `resume-builder/`, `project-stats.ts`).
  * Ensure all imports are resolved correctly without relative paths escaping the source boundary where possible.
* **CSS & Styles**:
  * Use Tailwind CSS utility classes inside frontend components.
  * Follow existing responsive layouts and design tokens. Keep color palettes consistent with dark mode defaults.

### 3. Testing Local Changes
* Before submitting a pull request, verify that the application compiles without any TypeScript or Next.js build errors:
  * Backend compilation check: `npm run build` (inside `/backend`).
  * Frontend compilation check: `npm run build` (inside `/frontend`).
* Run the local backend server and ensure all routes return expected results. Verify that Mongoose and Redis instances are running cleanly.

---

## 🛡️ Code of Conduct
* Be respectful and constructive in comments, discussions, and review reviews.
* Report any security vulnerabilities privately to maintainers instead of opening a public issue (refer to `SECURITY.md`).
