import os
import sqlite3
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Store the SQLite database in the same directory as app.py
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, "team.db")

# Initial 8 sample team members inserted only when the table is empty
SAMPLE_MEMBERS = [
    ("Arun", "Python Developer", 1),
    ("Priya", "UI/UX Designer", 1),
    ("Rahul", "Backend Developer", 0),
    ("Sneha", "Frontend Developer", 1),
    ("Karthik", "Database Administrator", 0),
    ("Divya", "Software Tester", 1),
    ("Vignesh", "Project Manager", 1),
    ("Meena", "Full Stack Developer", 0),
]


def get_db_connection():
    """Create and return a new SQLite connection with Row factory enabled."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create the members table if needed and seed sample data when empty."""
    conn = get_db_connection()
    try:
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS members (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    role TEXT NOT NULL,
                    available BOOLEAN NOT NULL DEFAULT 0
                )
                """
            )
            row = conn.execute("SELECT COUNT(*) AS count FROM members").fetchone()
            if row["count"] == 0:
                conn.executemany(
                    "INSERT INTO members (name, role, available) VALUES (?, ?, ?)",
                    SAMPLE_MEMBERS,
                )
    finally:
        conn.close()


def serialize_member(row):
    """Convert a SQLite member row into a JSON-serializable dictionary."""
    return {
        "id": row["id"],
        "name": row["name"],
        "role": row["role"],
        "available": bool(row["available"]),
    }


@app.route("/")
def index():
    """Serve the Team Availability Tracker dashboard."""
    return render_template("index.html")


@app.route("/members", methods=["GET"])
def get_members():
    """Retrieve all team members ordered by ID."""
    conn = get_db_connection()
    try:
        rows = conn.execute(
            "SELECT id, name, role, available FROM members ORDER BY id ASC"
        ).fetchall()
        members = [serialize_member(row) for row in rows]
        return jsonify(members), 200
    except sqlite3.Error as exc:
        return jsonify({"error": f"Database error: {exc}"}), 500
    finally:
        conn.close()


@app.route("/members/<int:member_id>", methods=["PATCH"])
def update_member_availability(member_id):
    """Update a team member's availability status in SQLite."""
    data = request.get_json(silent=True)

    # Validate request payload and ensure 'available' is a strict boolean
    if not isinstance(data, dict) or "available" not in data:
        return (
            jsonify({"error": "Request body must be JSON containing 'available'."}),
            400,
        )

    available = data["available"]
    if not isinstance(available, bool):
        return (
            jsonify({"error": "'available' must be a boolean (true or false)."}),
            400,
        )

    available_int = 1 if available else 0
    conn = get_db_connection()
    try:
        with conn:
            cursor = conn.execute(
                "UPDATE members SET available = ? WHERE id = ?",
                (available_int, member_id),
            )
            if cursor.rowcount == 0:
                return jsonify({"error": f"Member with id {member_id} not found."}), 404

            updated_row = conn.execute(
                "SELECT id, name, role, available FROM members WHERE id = ?",
                (member_id,),
            ).fetchone()

        return jsonify(serialize_member(updated_row)), 200
    except sqlite3.Error as exc:
        return jsonify({"error": f"Database error: {exc}"}), 500
    finally:
        conn.close()


# Ensure database is initialized when the module is imported or run directly
init_db()

if __name__ == "__main__":
    app.run(debug=True)
