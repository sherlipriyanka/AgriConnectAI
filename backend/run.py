"""Server startup and CLI entrypoint for AgriConnect AI Backend."""

import os
import sys
from dotenv import load_dotenv
from app import create_app
from app.database import init_db, reset_db

# Load environment variables from .env
load_dotenv()

# Create application instance with active FLASK_ENV
env_name = os.getenv("FLASK_ENV", "development")
app = create_app(env_name)

if __name__ == "__main__":
    # Allow simple CLI commands: python run.py init-db or python run.py reset-db
    if len(sys.argv) > 1:
        command = sys.argv[1].lower()
        if command == "init-db":
            print(f"Initializing database for environment: '{env_name}'...")
            init_db(app)
            print("Database initialized successfully.")
            sys.exit(0)
        elif command == "reset-db":
            print(f"Resetting database for environment: '{env_name}'...")
            reset_db(app)
            print("Database reset successfully.")
            sys.exit(0)
        else:
            print(f"Unknown command: '{command}'. Available commands: 'init-db', 'reset-db', or omit to start server.")
            sys.exit(1)

    port = int(os.getenv("PORT", 5000))
    debug = env_name == "development"
    print(f"Starting AgriConnect AI Backend on http://127.0.0.1:{port} (env: {env_name})")
    app.run(host="0.0.0.0", port=port, debug=debug)
