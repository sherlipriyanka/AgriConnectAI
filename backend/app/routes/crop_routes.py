"""Crop marketplace route controller for creating, browsing, filtering, and managing crops."""

from flask import Blueprint, current_app, g, jsonify, request, send_from_directory
from app.services import crop_service
from app.utils.decorators import role_required

crop_bp = Blueprint("crops", __name__)


@crop_bp.post("/")
@role_required("farmer")
def create_crop():
    """Create a new crop listing as an authenticated farmer.

    Accepts JSON or multipart/form-data (with optional 'images' or 'image' files).

    Request Body:
        crop_name (str): Produce name, e.g. 'Basmati Rice' (required)
        quantity (float): Quantity available (required, > 0)
        expected_price_per_unit (float): Asking price per unit (required, > 0)
        unit (str): 'kg', 'quintal', 'ton' (default: 'quintal')
        quality_grade (str): 'Grade A', 'Grade B', 'Grade C', 'Organic' (default: 'Grade A')
        category (str): 'Cereals', 'Vegetables', 'Fruits', etc. (default: 'Vegetables')
        harvest_date (str): 'YYYY-MM-DD' (optional)
        description (str): Detailed produce description (optional)
        state (str): State of location (defaults to farmer's state)
        district (str): District of location (defaults to farmer's district)

    Requires:
        Authorization: Bearer <token> (farmer role)
    """
    if request.is_json:
        data = request.get_json(silent=True) or {}
        files = None
    else:
        data = request.form.to_dict()
        files = request.files.getlist("images")
        if not files and "image" in request.files:
            files = [request.files["image"]]

    response, status = crop_service.create_crop_listing(g.current_user.id, data, files)
    return jsonify(response), status


@crop_bp.post("/<int:crop_id>/images")
@role_required("farmer")
def upload_images(crop_id: int):
    """Upload and attach one or more images to an existing crop listing.

    Accepts multipart/form-data with file field 'images' or 'image'.

    Requires:
        Authorization: Bearer <token> (farmer role and listing owner)
    """
    files = request.files.getlist("images")
    if not files and "image" in request.files:
        files = [request.files["image"]]

    response, status = crop_service.add_crop_images(crop_id, g.current_user.id, files)
    return jsonify(response), status


@crop_bp.get("/")
def list_crops():
    """Browse and search all available crop listings with multi-filter query parameters.

    Query Parameters:
        crop_name (str): Substring search in crop name
        category (str): Category filter
        state (str): State location filter
        district (str): District location filter
        quality_grade (str): Quality grade filter
        min_quantity (float): Minimum quantity filter
        max_quantity (float): Maximum quantity filter
        min_price (float): Minimum price filter
        max_price (float): Maximum price filter
        status (str): Listing status (default: 'available', or 'all')
        page (int): Page number (default: 1)
        limit (int): Items per page (default: 20)

    Returns:
        JSON with crops array, total count, and pagination data.
    """
    response, status = crop_service.get_crop_listings(request.args.to_dict())
    return jsonify(response), status


@crop_bp.get("/my-listings")
@role_required("farmer")
def get_my_listings():
    """Retrieve all crop listings belonging to the authenticated farmer.

    Query Parameters:
        status (str): Optional filter ('available', 'under_bidding', 'sold', 'all')

    Requires:
        Authorization: Bearer <token> (farmer role)
    """
    status_filter = request.args.get("status")
    response, status = crop_service.get_my_crop_listings(g.current_user.id, status_filter)
    return jsonify(response), status


@crop_bp.get("/<int:crop_id>")
def get_crop(crop_id: int):
    """Retrieve complete details for a single crop listing including farmer info and images."""
    response, status = crop_service.get_crop_by_id(crop_id)
    return jsonify(response), status


@crop_bp.put("/<int:crop_id>")
@role_required("farmer")
def update_crop(crop_id: int):
    """Update a crop listing. Enforces that only the creator can modify it.

    Requires:
        Authorization: Bearer <token> (farmer role and listing owner)
    """
    data = request.get_json(silent=True) or request.form.to_dict() or {}
    response, status = crop_service.update_crop_listing(crop_id, g.current_user.id, data)
    return jsonify(response), status


@crop_bp.delete("/<int:crop_id>")
@role_required("farmer")
def delete_crop(crop_id: int):
    """Delete a crop listing. Enforces that only the creator can delete it.

    Requires:
        Authorization: Bearer <token> (farmer role and listing owner)
    """
    response, status = crop_service.delete_crop_listing(crop_id, g.current_user.id)
    return jsonify(response), status


@crop_bp.get("/images/<filename>")
def serve_crop_image(filename: str):
    """Serve uploaded crop image file."""
    upload_folder = current_app.config.get("UPLOAD_FOLDER", "uploads")
    return send_from_directory(upload_folder, filename)
