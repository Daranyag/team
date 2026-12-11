# Team Availability Tracker

A responsive **Team Availability Tracker** web application built with **Python Flask**, **SQLite**, **HTML5**, **CSS3**, and **JavaScript (Fetch API)**.

## Features

- **Live Availability Dashboard**: Displays total members, available count, and unavailable count at the top.
- **Interactive Toggle Switches**: Each team member card includes an accessible toggle switch that persists availability changes to SQLite via `PATCH /members/<id>`.
- **Visual Status Indicators**:
  - **Available** members are shown in green cards with an `AVAILABLE` badge.
  - **Unavailable** members are shown in grey cards with a `NOT AVAILABLE` badge.
- **Server-Confirmed Updates & Rollback**: UI state and counters update only after server confirmation. Failed requests automatically roll back the toggle and display an error banner.
- **SQLite Persistence**: Automatically creates `team.db` and seeds 8 sample team members only when the `members` table is empty.
- **Responsive Design**: Adapts across desktop, tablet, and mobile screens using CSS Grid.

## Project Structure

```text
team_availability/
├── app.py
├── requirements.txt
├── team.db (auto-generated on startup)
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── script.js
```

## API Endpoints

- `GET /` — Serves the dashboard HTML.
- `GET /members` — Returns a JSON array of all team members (`id`, `name`, `role`, `available`).
- `PATCH /members/<id>` — Updates a member's availability (`{"available": true | false}`). Returns `200` with the updated member, `400` for invalid payloads, or `404` if the member ID does not exist.

## Getting Started

1. Navigate to the application directory:
   ```bash
   cd team_availability
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the application:
   ```bash
   python app.py
   ```
4. Open in your browser:
   ```text
   http://127.0.0.1:5000
   ```
