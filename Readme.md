# Shaadi Seating Solver 💍

### Intelligent Wedding Seating Management & Optimization Platform

**Plan smarter. Seat better. Celebrate together.**

Shaadi Seating Solver is an intelligent wedding seating management platform that helps wedding organisers create efficient, balanced and constraint-aware seating arrangements.

It combines guest management, table allocation, seating preferences and mathematical optimisation to simplify one of the most challenging parts of wedding planning.

Built using React, Node.js, Python, Google OR-Tools and Amazon DynamoDB.

---

## 🚀 Live Demo

**Try Shaadi Seating Solver:** [Open Live Application](https://shaadi-seating-solver-blond.vercel.app/login)

| Service | Deployment |
|---|---|
| Frontend | [Vercel](https://shaadi-seating-solver-blond.vercel.app/) |
| Backend API | [Render](https://shaadi-seating-backend.onrender.com/health) |
| Python Optimization Solver | [Render](https://shaadi-seating-solver.onrender.com/health) |
| Database | Amazon DynamoDB |

**Note:** Free hosting services may take some time to wake up after inactivity.

---

## 🌟 Project Overview

Planning seating arrangements for a wedding is more complicated than simply assigning guests to tables.

Organisers need to consider family relationships, guest preferences, accessibility requirements, table capacities and people who should or should not sit together.

Managing all these conditions manually becomes increasingly difficult as the guest list grows.

**Shaadi Seating Solver solves this problem by providing an intelligent platform that manages wedding guests, understands seating constraints and generates optimised seating arrangements automatically.**

The platform allows organisers to review, modify and publish seating arrangements while maintaining arrangement versions and reports.

## 🎯 Problem Statement

Traditional wedding seating planning involves several challenges:

- Managing hundreds of guests and their family information.
- Ensuring that family members and selected guests sit together.
- Keeping guests with conflicting relationships at separate tables.
- Managing table capacities and different seating zones.
- Providing accessible seating for guests who require it.
- Handling last-minute guest additions and changes.
- Avoiding manual errors while preparing seating charts.

Our goal is to make this process faster, more organised and more reliable.

## ✨ Key Features

### 1. Organiser Authentication

- Organiser registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Forgot password and password reset functionality.
- Organiser-level access control.

### 2. Wedding Management

- Create and manage multiple weddings.
- Maintain separate wedding workspaces.
- Manage wedding information and status.
- Support wedding archival and restoration.

### 3. Guest Management

- Register individual guests.
- Update and delete guest information.
- Organise guests using family IDs.
- Bulk guest registration.
- Mark guests who require accessible seating.

### 4. Table Management

- Create and manage tables.
- Configure table numbers and seating capacities.
- Define seating zones such as:
  - FAMILY
  - FRIENDS
  - VIP
  - GENERAL
- Specify whether a table supports accessible seating.

### 5. Seating Constraints

The platform supports different seating requirements:

| Constraint | Description |
|---|---|
| MUST_SIT_TOGETHER | Guests must be assigned to the same table. |
| CANNOT_SIT_TOGETHER | Guests must be assigned to different tables. |
| PREFERRED_ZONE | Guests prefer a particular seating zone. |
| PREFERRED_TABLE | Guests prefer a particular table. |

Constraints can be configured with hard or soft priorities, and preferences can have different priority levels.

### 6. Intelligent Seating Optimization

The optimisation engine uses **Google OR-Tools CP-SAT** to generate seating arrangements.

It considers:

- Guest requirements.
- Table capacities.
- Accessibility requirements.
- Family and relationship constraints.
- Seating preferences.

The engine returns optimisation statuses such as OPTIMAL, FEASIBLE and INFEASIBLE.

For larger inputs, the implementation also supports a validated greedy arrangement path.

### 7. Draft and Publishing Workflow

- Generate a seating arrangement as a draft.
- Review the generated arrangement.
- Manually move guests between tables.
- Publish the final seating arrangement.
- Maintain seating arrangement versions.
- Restore previous arrangements.

### 8. Reports and Export

- View seating reports.
- Review guest and table statistics.
- Export seating information as CSV.
- Track guest assignments and table utilisation.

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| API Communication | Axios |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | Amazon DynamoDB |
| Database SDK | AWS SDK for JavaScript |
| Optimisation API | Python FastAPI |
| Optimisation Engine | Google OR-Tools CP-SAT |
| Data Validation | Pydantic |
| Authentication | JWT |
| Password Security | bcryptjs |
| Email | Nodemailer / SMTP |
| Frontend Hosting | Vercel |
| Backend and Solver Hosting | Render |

---

## ☁️ AWS Integration

Amazon DynamoDB is used as the persistent database for Shaadi Seating Solver.

The Node.js backend communicates with DynamoDB using the AWS SDK for JavaScript.

### Where AWS is used

**Amazon DynamoDB**

- Stores organiser and wedding-related application data.
- Stores guest information and family relationships.
- Stores table configurations and seating constraints.
- Stores seating assignments and arrangement versions.
- Supports querying data using configured indexes.

**AWS SDK for JavaScript**

- Connects the backend to Amazon DynamoDB.
- Executes database operations such as creating, retrieving, updating and deleting records.

### Why DynamoDB?

DynamoDB provides a managed NoSQL database that supports flexible data models and scalable access patterns. It allows the application to persist wedding data without managing database servers.

AWS is an actual part of the application's backend data layer, not simply mentioned as a future integration.

---

## 🏗️ System Architecture

Shaadi Seating Solver follows a three-tier application architecture with a dedicated optimisation service.

```mermaid
flowchart TD
    A[Organiser / Browser]
    B[React + Vite Frontend]
    C[Node.js + Express Backend]
    D[(Amazon DynamoDB)]
    E[Python FastAPI Solver]
    F[Google OR-Tools CP-SAT]
    G[Optimised Assignments]
    H[Draft and Published Seating]

    A --> B
    B -->|REST API + JWT| C
    C <-->|Read / Write| D
    C -->|Optimisation Request| E
    E --> F
    F --> G
    G --> E
    E --> C
    C --> H
    H --> B
```

### Deployed Services

- **Frontend:** React application hosted on Vercel.
- **Backend:** Node.js and Express API hosted on Render.
- **Optimisation Service:** Python FastAPI application hosted on Render.
- **Database:** Amazon DynamoDB.

### Optimisation Workflow

1. The organiser creates a wedding.
2. Guests and tables are registered.
3. Seating constraints and preferences are configured.
4. The backend retrieves the required information from DynamoDB.
5. The backend sends the structured request to the Python optimisation API.
6. Google OR-Tools calculates a seating arrangement.
7. The solver returns assignments and an optimisation status.
8. The backend validates and saves the arrangement as a draft.
9. The organiser reviews and publishes the final arrangement.

---

## 📸 Application Screenshots

Screenshots of the working application will be added here.

| Application Area | Screenshot |
|---|---|
| Organiser Dashboard | To be added |
| Guest Management | To be added |
| Table Management | To be added |
| Seating Constraints | To be added |
| Optimised Seating Chart | To be added |
| Reports | To be added |

---

## 📂 Project Structure

```text
ShaadiSolver/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
├── solver/
│   ├── app/
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── optimizer.py
│   │   └── validator.py
│   └── requirements.txt
│
├── .gitignore
└── Readme.md
```

---

## 🚀 Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js and npm.
- Python and pip.
- An AWS account with the required DynamoDB permissions.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/janvi-chhirang/Shaadi-Seating-Solver.git
cd Shaadi-Seating-Solver
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=3000

AWS_REGION=ap-south-1
DYNAMODB_TABLE=ShaadiSeatingDB

SOLVER_URL=http://127.0.0.1:8000

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d

FRONTEND_URL=http://localhost:5173

SMTP_EMAIL=your_email
SMTP_PASSWORD=your_email_app_password
```

Configure AWS credentials securely using your local AWS profile or another supported credential provider.

Start the backend:

```bash
npm run dev
```

Backend health endpoint:

```text
http://localhost:3000/health
```

### 3. Python Optimisation Service Setup

Open another terminal from the project root:

```bash
cd solver
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\Scripts\activate
```

**macOS/Linux:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the optimisation service:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Solver health endpoint:

```text
http://127.0.0.1:8000/health
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:3000/api
```

Start the frontend:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

---

## 🧪 Testing and Validation

The application has been tested locally with the following scenarios:

| Test Scenario | Result |
|---|---|
| API health checks | Passed |
| Successful seating optimisation | Passed |
| Insufficient table capacity | Passed |
| Empty guest list | Passed |
| Conflicting hard constraints | Passed |
| Accessibility capacity validation | Passed |
| Guest registration and updates | Passed |
| Authentication and access isolation | Passed |
| Draft generation and publishing | Passed |
| Reports and CSV export | Passed |

The optimisation engine has also been benchmarked with different guest and table sizes, and generated assignments were checked using an independent validator.

The deployed application has additionally been tested for login and the main wedding management and optimisation workflows.

---

## 🔐 Security Considerations

- Passwords are hashed before being stored.
- Protected wedding APIs require JWT authentication.
- Organiser ownership is checked for wedding operations.
- Environment variables are used for sensitive configuration.
- AWS credentials and secrets should never be committed to the repository.
- Production environment variables are configured through hosting provider settings.

The application is a working hackathon implementation. Additional production hardening, including rate limiting, monitoring and further security reviews, should be completed before a larger-scale production rollout.

---

## 👥 Team

### Vedant — Backend Development

- Backend API development using Node.js and Express.
- Amazon DynamoDB integration.
- Organiser authentication and authorisation.
- Guest, table and constraint management APIs.
- Integration of the Python optimisation service.
- Seating assignment, publishing and version management.

### Janvi — Frontend Development

- React frontend development.
- Dashboard and wedding workspace UI.
- Guest and table management interfaces.
- Constraint management interface.
- Seating optimisation interface.
- Seating chart and manual adjustment experience.
- Reports and CSV export interface.

---

## 🤖 AI Tools and Third-Party Credits

AI-assisted development tools were used during development.

The specific tools and their contributions should be disclosed accurately in accordance with the hackathon's AI usage and third-party contribution requirements.

Third-party libraries and frameworks are used under their respective licences. Refer to their package documentation and licence files.

---

## 🎥 Demo Video

**Project Demonstration:** [Add YouTube Demo Link Here]

The recorded demonstration will cover:

- The problem and proposed solution.
- Organiser workflow and application features.
- Seating constraints and optimisation.
- AWS DynamoDB integration.
- The final seating arrangement.

---

## 📌 Future Improvements

- Real-time collaboration between wedding organisers.
- Guest RSVP integration.
- Advanced seating preference recommendations.
- Improved large-scale optimisation performance.
- Automated guest notifications.
- Enhanced analytics and reporting.

---

## ❤️ Built With Purpose

Shaadi Seating Solver aims to make wedding seating planning simpler, smarter and more organised.

**Because every guest deserves a comfortable seat, and every celebration deserves a better plan.**

---

**Project:** Shaadi Seating Solver  
**Hackathon:** AWS Winter Hacks  
**Team:** Vedant & Janvi
