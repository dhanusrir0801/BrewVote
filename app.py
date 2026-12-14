from flask import Flask, jsonify, render_template
from database import get_db_connection, init_db

app = Flask(__name__)

# Ensure database table and initial seed data exist on startup
init_db()


@app.route("/")
def index():
    """Serve the main BrewVote single-page application."""
    return render_template("index.html")


@app.route("/items", methods=["GET"])
def get_items():
    """
    Fetch all coffee items from SQLite sorted by votes in descending order.
    Ties are broken consistently by ascending ID.
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, name, votes FROM items ORDER BY votes DESC, id ASC"
        )
        rows = cursor.fetchall()
        conn.close()

        items = [
            {"id": row["id"], "name": row["name"], "votes": row["votes"]}
            for row in rows
        ]
        return jsonify(items), 200
    except Exception as e:
        return jsonify({"error": "Failed to fetch coffee items.", "details": str(e)}), 500


@app.route("/items/<int:item_id>/vote", methods=["POST"])
def vote_item(item_id):
    """
    Increment the vote count for a given coffee ID by exactly 1.
    Returns 404 if the coffee ID does not exist.
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # Verify the item exists first using parameterized SQL
        cursor.execute("SELECT id, name, votes FROM items WHERE id = ?", (item_id,))
        item = cursor.fetchone()

        if item is None:
            conn.close()
            return jsonify({"error": f"Coffee with ID {item_id} not found."}), 404

        # Atomically increment votes by 1
        cursor.execute(
            "UPDATE items SET votes = votes + 1 WHERE id = ?",
            (item_id,),
        )
        conn.commit()

        # Retrieve the updated row
        cursor.execute("SELECT id, name, votes FROM items WHERE id = ?", (item_id,))
        updated_item = cursor.fetchone()
        conn.close()

        return jsonify(
            {
                "id": updated_item["id"],
                "name": updated_item["name"],
                "votes": updated_item["votes"],
                "message": f"Vote recorded for {updated_item['name']}!",
            }
        ), 200
    except Exception as e:
        return jsonify({"error": "An error occurred while recording your vote.", "details": str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5001)