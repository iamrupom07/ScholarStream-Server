# 📦 ScholarStream Server

This repository contains the server-side (backend) code for **ScholarStream**, a full-stack web application. It provides the REST API that powers the ScholarStream client, handles authentication/authorization, and performs database operations.

## 🔗 Quick Links

- **Live API:** `https://scholar-stream-server-tau.vercel.app/`
- **Client-Side Repository:** `https://github.com/iamrupom07/ScholarStream-Client`
- **Client Live Website:** `https://schloarstream.web.app/`

---

## ✨ Features

- **REST API:** Provides endpoints to manage ScholarStream resources.
- **Authentication & Authorization:** Secures private routes using **JWT** (and/or Firebase token verification if used).
- **CRUD Operations:** Create, read, update, and delete core resources (e.g., papers/articles, bookmarks, notes, users).
- **Secure Configuration:** Uses environment variables to protect secrets (DB credentials, JWT secret, etc.).
- **CORS Enabled:** Allows requests from the client domain.
- **Error Handling:** Basic error responses and validation (as implemented).



