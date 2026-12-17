# BrewVote – Discover. Vote. Celebrate Coffee.

BrewVote is a full-stack specialty coffee rating and community voting web application built with **Python Flask**, **SQLite**, and **Vanilla JavaScript**. Users can explore six signature coffee varieties, cast real-time votes backed by persistent SQLite storage, and watch the live leaderboard update immediately.

## Features

- **Specialty Coffee Showcase:** Responsive card grid displaying Caramel Latte, Cappuccino, Mocha, Espresso, Cold Brew, and Vanilla Latte with photography and tasting notes.
- **Persistent SQLite Voting:** Every click on **Vote Now** sends a `POST` request to the Flask API, atomically increments the vote count in SQLite, and persists across server restarts.
- **Real-Time Leaderboard:** Automatically sorts coffees in descending order of votes, highlights the #1 Winner(s), handles tied vote counts accurately, and displays vote share percentages.
- **Resilient Frontend UX:** Prevents duplicate clicks during in-flight requests, provides button loading spinners, toast confirmations, and safe DOM rendering.

## Technologies Used

- **Backend:** Python 3, Flask
- **Database:** SQLite3 (parameterized SQL queries)
- **Frontend:** HTML5, CSS3 (Custom Properties, Grid, Flexbox), Vanilla JavaScript (Fetch API)
- **Icons & Fonts:** Lucide Icons, Google Fonts (`Poppins` & `Inter`)

## Folder Structure

```text
BrewVote/
├── app.py
├── database.py
├── requirements.txt
├── README.md
├── brewvote.db          # Auto-created on first launch
├── templates/
│   └── index.html
├── static/
│   ├── style.css
│   └── script.js
└── screenshots/

## Installation and Setup

### Prerequisites
- Python 3.10 or above
- Git

### 1. Clone the repository
```bash
git clone https://github.com/dhanusrir0801/BrewVote.git
cd BrewVote
```

### 2. Create virtual environment
```bash
python -m venv venv
```

### 3. Activate virtual environment (Windows)
```bash
venv\Scripts\activate
```

### 4. Install dependencies
```bash
pip install -r requirements.txt
```

### 5. Start the application
```bash
python app.py
```

### 6. Open in browser
http://127.0.0.1:5001

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /items | Retrieve all coffee items |
| POST | /items/1/vote | Add one vote to coffee ID 1 |

## Screenshot.
![BrewVote Home Page](screenshots/brewvote-home.png)