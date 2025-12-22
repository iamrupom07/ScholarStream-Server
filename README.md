# 📦 ScholarStream Server

This repository contains the server-side (backend) code for **ScholarStream**, a full-stack web application. It provides the REST API that powers the ScholarStream client, handles authentication/authorization, and performs database operations.

## 🔗 Quick Links

- **Live API:** `https://scholar-stream-server-tau.vercel.app/`
- **Client-Side Repository:** `https://github.com/iamrupom07/ScholarStream-Client`
- **Client Live Website:** `https://schloarstream.web.app/`

---


## ✨ Features

* **RESTful API:** Well-structured REST API endpoints for all CRUD operations.
* **User Authentication:** JWT-based authentication for secure access to protected routes.
* **MongoDB Database:** NoSQL database for storing users, scholarships, applications, and reviews.
* **Role-Based Access:** Different access levels for users, moderators, and admins.
* **Payment Processing:** Stripe integration for handling scholarship application fees.
* **Data Validation:** Server-side validation to ensure data integrity.
* **Secure Routes:** Protected API endpoints that require valid authentication tokens.

---

## 🛠️ Technology Stack

* **Runtime:** [Node.js](https://nodejs.org/)
* **Framework:** [Express.js](https://expressjs.com/)
* **Database:** [MongoDB](https://www.mongodb.com/)
* **Authentication:** [JSON Web Token (JWT)](https://jwt.io/)
* **Payment:** [Stripe](https://stripe.com/)
* **Hosting:** [Vercel](https://vercel.com/)

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/scholarships` | Get all scholarships |
| GET | `/scholarships/:id` | Get a single scholarship by ID |
| POST | `/scholarships` | Add a new scholarship (Admin) |
| PUT | `/scholarships/:id` | Update a scholarship (Admin) |
| DELETE | `/scholarships/:id` | Delete a scholarship (Admin) |
| GET | `/applications` | Get all applications |
| POST | `/applications` | Submit a new application |
| GET | `/users` | Get all users (Admin) |
| POST | `/jwt` | Generate JWT token |
| POST | `/create-payment-intent` | Create Stripe payment intent |

---

## ⚙️ Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

You must have [Node.js](https://nodejs.org/en/) (which includes npm) installed on your local machine.

### Installation

1.  **Clone the repository:**
    ```sh
    git clone https://github.com/iamrupom07/ScholarStream-Server.git
    ```


2.  **Navigate to the project directory:**
    ```sh
    cd ScholarStream-Server
    ```

3.  **Install dependencies:**
    ```sh
    npm install
    ```

4.  **Create an environment file:**
    Create a `.env` file in the root of the project. Add the following environment variables:

    ```env
    PORT=5000
    DB_USER=your_mongodb_username
    DB_PASS=your_mongodb_password
    ACCESS_TOKEN_SECRET=your_jwt_secret_key
    STRIPE_SECRET_KEY=your_stripe_secret_key
    ```

5.  **Run the application:**
    ```sh
    npm start
    ```
    
    Or for development with nodemon:
    ```sh
    npm run dev
    ```

The server will run at `http://localhost:3000`


---

## 📁 Project Structure

```
ScholarStream-Server/
├── index.js
├── package.json
├── .env
├── .gitignore
├── vercel.json
└── README.md
```

---

## 🧑‍💻 Author

* **Rupom (iamrupom07)**
* GitHub: [@iamrupom07](https://github.com/iamrupom07)

---


