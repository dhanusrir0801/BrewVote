import sqlite3
import os

# Store the SQLite database file in the root project directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "brewvote.db")


def get_db_connection():
    """Create and return a SQLite connection with row_factory enabled."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """
    Initialize the SQLite database.
    Creates the 'items' table if it does not exist and seeds the 6 default
    coffee varieties only when the table is empty (prevents duplicates on restart).
    """
    conn = get_db_connection()
    cursor = conn.cursor()

    # Create table matching the exact required schema
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            votes INTEGER DEFAULT 0
        )
        """
    )

    # Check if records already exist
    cursor.execute("SELECT COUNT(*) FROM items")
    count = cursor.fetchone()[0]

    if count == 0:
        initial_coffees = [
            ("Caramel Latte", 0),
            ("Cappuccino", 0),
            ("Mocha", 0),
            ("Espresso", 0),
            ("Cold Brew", 0),
            ("Vanilla Latte", 0),
        ]
        # Parameterized batch insert
        cursor.executemany(
            "INSERT INTO items (name, votes) VALUES (?, ?)",
            initial_coffees,
        )

    conn.commit()
    conn.close()