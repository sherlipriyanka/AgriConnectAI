"""Flask extension instances initialized without an application instance.

Follows the Application Factory pattern to prevent circular imports and allow
clean testing with multiple application instances.
"""

from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_sqlalchemy import SQLAlchemy

# Database ORM instance
db = SQLAlchemy()

# JSON Web Token authentication manager
jwt = JWTManager()

# Cross-Origin Resource Sharing handler for frontend connection
cors = CORS()
