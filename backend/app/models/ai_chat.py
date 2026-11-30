"""AI Agricultural Assistant database models for advisory sessions, questions, and replies."""

import json
from typing import Any, Dict
from app.extensions import db
from app.models.base import BaseModel


class AIChatSession(BaseModel):
    """Conversation session between a user (farmer or buyer) and the AI Agricultural Assistant.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        user_id: Foreign key referencing the authenticated user.
        title: Short title summarizing the conversation topic.
        topic: Advisory category ('general', 'pricing', 'crop_health', 'market_trends').
        status: Session status ('active', 'archived').
    """

    __tablename__ = "ai_chat_sessions"

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = db.Column(db.String(120), default="Agricultural Advisory", nullable=False)
    topic = db.Column(db.String(50), default="general", nullable=False)
    status = db.Column(db.String(20), default="active", nullable=False)

    # Relationships
    user = db.relationship("User", backref=db.backref("ai_chat_sessions", cascade="all, delete-orphan"))
    messages = db.relationship(
        "AIChatMessage",
        backref="session",
        cascade="all, delete-orphan",
        lazy="dynamic",
        order_by="asc(AIChatMessage.created_at)",
    )

    def to_dict(self, include_messages: bool = False, limit: int = 50) -> Dict[str, Any]:
        """Convert session to dictionary with optional message history."""
        data = super().to_dict()
        data["message_count"] = self.messages.count()
        if include_messages:
            msg_list = self.messages.limit(limit).all()
            data["messages"] = [m.to_dict() for m in msg_list]
        return data


class AIChatMessage(BaseModel):
    """Individual question or advisory response in an AI chat session.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        session_id: Foreign key referencing the parent AIChatSession.
        sender: Party who generated the message ('user' or 'assistant').
        message: Full text content of question or agricultural advice.
        category: Sub-category ('general', 'pricing_guidance', 'disease_diagnosis').
        structured_data: JSON string containing machine-readable metrics (price bands, confidence).
    """

    __tablename__ = "ai_chat_messages"

    session_id = db.Column(
        db.Integer,
        db.ForeignKey("ai_chat_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    sender = db.Column(db.String(20), nullable=False)  # 'user' or 'assistant'
    message = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), default="general", nullable=False)
    structured_data = db.Column(db.Text, nullable=True)

    def to_dict(self) -> Dict[str, Any]:
        """Convert message to dictionary, safely parsing structured_data if present."""
        data = super().to_dict()
        if self.structured_data:
            try:
                data["structured_data"] = json.loads(self.structured_data)
            except (ValueError, TypeError):
                data["structured_data"] = None
        else:
            data["structured_data"] = None
        return data
