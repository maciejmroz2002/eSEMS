# Introduction

This is **eSEMS (Electronic Sports Event Management System)**, a comprehensive academic project developed as part of university coursework. The project demonstrates the implementation of a full-stack web application for managing sports events, matches, teams, and participant scheduling.

## Project Purpose

This project was created as an educational exercise to pass the subject and showcase proficiency in:
- Full-stack web development
- Backend development with Django REST Framework
- Frontend development with React and Vite
- Database design and management
- User authentication and authorization
- Real-time notifications and event handling

The system allows different user roles (Admin, Organizer, Judge, Team Leader, Player, Viewer) to interact with a sports event management platform, demonstrating role-based access control and complex business logic.

# Getting Started

Follow the instructions below to set up the development environment and run the eSEMS application on your system.

## Requirements

- Python 3.12+
- Node.js 18+ (Includes npm)
- PostgreSQL (docker)

## Installation

**Clone the Repository:**

1. Go to the [Repos](https://dev.azure.com/ISD2025-2026/_git/eSEMS) in AzureDevOps
2. Click on "Clone"
3. Click on "Generate Git Credentials" and save your username and password somewhere, you will need it
4. Go to your terminal and paste

```bash
git clone https://ISD2025-2026@dev.azure.com/ISD2025-2026/eSEMS/_git/eSEMS
```

5. Input your password
6. Done

## Backend

#### Create the virtual environment.

1. For Windows:

```bash
py -m venv venv
```

2.  For Linux:

```bash
python3 -m venv venv
```

#### Activate the environment (Linux/WSL/macOS)

```bash
source venv/bin/activate
```

#### OR (Windows)

```bash
.\venv\Scripts\activate
```

#### Install Python Dependencies (from the ROOT directory)

```bash
pip install -r requirements.txt
```

p.s. if at this point you get a very long error, ending with:

```bash
ERROR: No matching distribution found for Django==6.0
```

...it probably means that you use an older version of Python. We need to have Python 3.12+.
You can get a new version of Python from here: https://www.python.org/downloads/
In order to check your current version of python, just in a terminal (VS code, Antigravity or any other IDE that you use):

```bash
python --version
```

## Frontend

#### Install Node Dependencies

```bash
cd frontend
npm install
```

I recommend setting your git config for this specific repository so that you can use your Aspira email for commits.

```bash
git config --local user.name "<YOURNAME_YOURSURNAME>"
git config --local user.email "<YOUREMAIL@example.com>"
```

#### To run a server, write a command in git bash:
```bash
npm run dev
```
##### Access it via /localhost:5173

### Database Setup

#### Start PostgreSQL (Docker)

```bash
docker-compose up -d
```
##### Run this command to check if the database is running

```bash
docker ps
```

#### Run Migrations

```bash
cd backend
..\venv\Scripts\python.exe manage.py migrate
```

#### Load Initial Data (fixtures)

```bash
..\venv\Scripts\python.exe manage.py loaddata fixtures/initial_data.json
```

#### Dev Login Credentials

| Role        | Username    | Password      |
| ----------- | ----------- | ------------- |
| Admin       | admin       | admin123      |
| Organizer   | organizer1  | organizer123  |
| Judge       | judge1      | judge123      |
| Team Leader | teamleader1 | teamleader123 |
| Player      | player1     | player123     |
| Viewer      | viewer1     | viewer123     |

### Run the Server

```bash
cd backend
..\venv\Scripts\python.exe manage.py runserver 8000
```
#####or
```bash
python manage.py runserver 8000
```

- Dashboard: http://localhost:8000/
- API: http://localhost:8000/api/
- Admin: http://localhost:8000/admin/

# Build and Test

## Running Tests

The project includes test suites for both backend and frontend components:

**Backend Tests:**
```bash
cd backend
python manage.py test
```

**Frontend Tests:**
```bash
cd frontend
npm run test
```

## Building for Production

**Backend:**
The Django application can be deployed using standard Django deployment procedures with a production-ready server like Gunicorn.

**Frontend:**
```bash
cd frontend
npm run build
```

This creates an optimized production build in the `dist/` directory.

# Project Structure

- **Backend**: Django REST Framework application with multiple apps (core, events, matches, teams)
- **Frontend**: React application built with Vite for fast development and optimized builds
- **Database**: PostgreSQL for data persistence
- **Documentation**: API endpoints and user roles defined in models and serializers
