"""Crop marketplace business logic for listings, searching, filtering, and image management."""

import os
import uuid
from typing import Any, Dict, List, Tuple
from flask import current_app
from werkzeug.utils import secure_filename
from app.extensions import db
from app.models.crop import CropImage, CropListing
from app.models.user import User

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def allowed_file(filename: str) -> bool:
    """Check if uploaded file has an approved image extension."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def save_crop_image_file(file_storage, upload_folder: str) -> Tuple[str, str]:
    """Securely save an uploaded image file with a unique filename.

    Returns:
        Tuple of (filename, relative_url).
    """
    original_name = secure_filename(file_storage.filename or "crop.jpg")
    unique_prefix = uuid.uuid4().hex[:12]
    filename = f"{unique_prefix}_{original_name}"
    filepath = os.path.join(upload_folder, filename)

    os.makedirs(upload_folder, exist_ok=True)
    file_storage.save(filepath)

    image_url = f"/api/crops/images/{filename}"
    return filename, image_url


def create_crop_listing(
    farmer_id: int,
    data: Dict[str, Any],
    files: List[Any] | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Create a new crop listing for a verified farmer.

    Args:
        farmer_id: ID of the authenticated farmer.
        data: Crop metadata dictionary.
        files: Optional list of uploaded image FileStorage objects.

    Returns:
        Tuple of (response_dict, status_code).
    """
    farmer = db.session.get(User, farmer_id)
    if not farmer or farmer.role != "farmer":
        return {"error": "Forbidden", "message": "Only registered farmers can list crops."}, 403

    crop_name = (data.get("crop_name") or "").strip()
    if not crop_name:
        return {"error": "Validation Error", "message": "Field 'crop_name' is required."}, 400

    try:
        quantity = float(data.get("quantity", 0))
        if quantity <= 0:
            return {"error": "Validation Error", "message": "Field 'quantity' must be greater than 0."}, 400
    except (ValueError, TypeError):
        return {"error": "Validation Error", "message": "Field 'quantity' must be a valid number."}, 400

    try:
        expected_price = float(data.get("expected_price_per_unit", 0))
        if expected_price <= 0:
            return {
                "error": "Validation Error",
                "message": "Field 'expected_price_per_unit' must be greater than 0.",
            }, 400
    except (ValueError, TypeError):
        return {
            "error": "Validation Error",
            "message": "Field 'expected_price_per_unit' must be a valid number.",
        }, 400

    unit = (data.get("unit") or "quintal").strip().lower()
    if unit not in CropListing.VALID_UNITS:
        unit = "quintal"

    quality_grade = (data.get("quality_grade") or "Grade A").strip()
    category = (data.get("category") or "Vegetables").strip()
    harvest_date = data.get("harvest_date")
    description = data.get("description", "").strip() or None
    state = data.get("state") or farmer.state
    district = data.get("district") or farmer.district

    new_crop = CropListing(
        farmer_id=farmer.id,
        crop_name=crop_name,
        category=category,
        quantity=quantity,
        unit=unit,
        quality_grade=quality_grade,
        harvest_date=harvest_date,
        expected_price_per_unit=expected_price,
        description=description,
        state=state,
        district=district,
        status="available",
    )

    db.session.add(new_crop)
    db.session.flush()  # Populates new_crop.id for images

    # Handle image uploads if provided
    upload_folder = current_app.config.get("UPLOAD_FOLDER", "uploads")
    if files:
        for idx, file in enumerate(files):
            if file and file.filename and allowed_file(file.filename):
                filename, image_url = save_crop_image_file(file, upload_folder)
                crop_img = CropImage(
                    crop_id=new_crop.id,
                    image_filename=filename,
                    image_url=image_url,
                    is_primary=(idx == 0),
                )
                db.session.add(crop_img)

    db.session.commit()

    # Gamification: Award 20 points for new crop listing
    from app.services.reward_service import award_farmer_points
    award_farmer_points(
        farmer.id,
        20,
        "crop_listing",
        f"Listed crop '{new_crop.crop_name}' ({new_crop.quantity} {new_crop.unit})",
    )

    return {
        "message": "Crop listed successfully.",
        "crop": new_crop.to_dict(),
    }, 201


def get_crop_listings(filters: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Retrieve filtered, searchable list of active crop listings.

    Args:
        filters: Dictionary of query parameters (crop_name, category, state,
            district, quality_grade, min_quantity, min_price, page, limit, status).

    Returns:
        Tuple of (response_dict, status_code).
    """
    query = CropListing.query

    # Status filter - default to available crops for buyers
    status = filters.get("status", "available").strip().lower()
    if status != "all":
        query = query.filter(CropListing.status == status)

    # Search by crop name (case-insensitive substring)
    crop_name = filters.get("crop_name", "").strip()
    if crop_name:
        query = query.filter(CropListing.crop_name.ilike(f"%{crop_name}%"))

    # Filter by category
    category = filters.get("category", "").strip()
    if category:
        query = query.filter(CropListing.category.ilike(f"%{category}%"))

    # Location filters
    state = filters.get("state", "").strip()
    if state:
        query = query.filter(CropListing.state.ilike(f"%{state}%"))

    district = filters.get("district", "").strip()
    if district:
        query = query.filter(CropListing.district.ilike(f"%{district}%"))

    # Quality grade filter
    quality_grade = filters.get("quality_grade", "").strip()
    if quality_grade:
        query = query.filter(CropListing.quality_grade == quality_grade)

    # Quantity range filters
    min_quantity = filters.get("min_quantity")
    if min_quantity:
        try:
            query = query.filter(CropListing.quantity >= float(min_quantity))
        except (ValueError, TypeError):
            pass

    max_quantity = filters.get("max_quantity")
    if max_quantity:
        try:
            query = query.filter(CropListing.quantity <= float(max_quantity))
        except (ValueError, TypeError):
            pass

    # Price range filters
    min_price = filters.get("min_price")
    if min_price:
        try:
            query = query.filter(CropListing.expected_price_per_unit >= float(min_price))
        except (ValueError, TypeError):
            pass

    max_price = filters.get("max_price")
    if max_price:
        try:
            query = query.filter(CropListing.expected_price_per_unit <= float(max_price))
        except (ValueError, TypeError):
            pass

    # Order by newest first
    query = query.order_by(CropListing.created_at.desc())

    # Pagination
    try:
        page = max(1, int(filters.get("page", 1)))
        limit = min(100, max(1, int(filters.get("limit", 20))))
    except (ValueError, TypeError):
        page = 1
        limit = 20

    total_count = query.count()
    crops = query.offset((page - 1) * limit).limit(limit).all()

    total_pages = (total_count + limit - 1) // limit if limit else 1

    return {
        "crops": [c.to_dict() for c in crops],
        "total": total_count,
        "page": page,
        "limit": limit,
        "total_pages": total_pages,
    }, 200


def get_my_crop_listings(
    farmer_id: int,
    status_filter: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Retrieve all crop listings created by the authenticated farmer.

    Args:
        farmer_id: ID of the authenticated farmer.
        status_filter: Optional status filter ('all', 'available', 'under_bidding', 'sold').

    Returns:
        Tuple of (response_dict, status_code).
    """
    query = CropListing.query.filter_by(farmer_id=farmer_id)
    if status_filter and status_filter.lower() != "all":
        query = query.filter_by(status=status_filter.lower())

    query = query.order_by(CropListing.created_at.desc())
    crops = query.all()

    return {
        "crops": [c.to_dict() for c in crops],
        "count": len(crops),
    }, 200


def get_crop_by_id(crop_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve complete details for a single crop listing.

    Args:
        crop_id: Primary key of the crop listing.

    Returns:
        Tuple of (response_dict, status_code).
    """
    crop = db.session.get(CropListing, crop_id)
    if not crop:
        return {"error": "Not Found", "message": "Crop listing not found."}, 404

    return {"crop": crop.to_dict(include_farmer=True)}, 200


def update_crop_listing(
    crop_id: int,
    farmer_id: int,
    data: Dict[str, Any],
) -> Tuple[Dict[str, Any], int]:
    """Update an existing crop listing with ownership enforcement.

    Args:
        crop_id: ID of the listing to update.
        farmer_id: ID of the authenticated farmer requesting the update.
        data: Updated fields.

    Returns:
        Tuple of (response_dict, status_code).
    """
    crop = db.session.get(CropListing, crop_id)
    if not crop:
        return {"error": "Not Found", "message": "Crop listing not found."}, 404

    if crop.farmer_id != farmer_id:
        return {
            "error": "Forbidden",
            "message": "You are not authorized to modify another farmer's crop listing.",
        }, 403

    if crop.status == "sold":
        return {
            "error": "Bad Request",
            "message": "Cannot modify a crop listing that has already been sold.",
        }, 400

    if "crop_name" in data and data["crop_name"].strip():
        crop.crop_name = data["crop_name"].strip()
    if "category" in data and data["category"].strip():
        crop.category = data["category"].strip()

    if "quantity" in data:
        try:
            q = float(data["quantity"])
            if q <= 0:
                return {"error": "Validation Error", "message": "quantity must be greater than 0."}, 400
            crop.quantity = q
        except (ValueError, TypeError):
            return {"error": "Validation Error", "message": "quantity must be a valid number."}, 400

    if "unit" in data and data["unit"].strip().lower() in CropListing.VALID_UNITS:
        crop.unit = data["unit"].strip().lower()

    if "quality_grade" in data and data["quality_grade"].strip():
        crop.quality_grade = data["quality_grade"].strip()

    if "harvest_date" in data:
        crop.harvest_date = data["harvest_date"]

    if "expected_price_per_unit" in data:
        try:
            p = float(data["expected_price_per_unit"])
            if p <= 0:
                return {
                    "error": "Validation Error",
                    "message": "expected_price_per_unit must be greater than 0.",
                }, 400
            crop.expected_price_per_unit = p
        except (ValueError, TypeError):
            return {
                "error": "Validation Error",
                "message": "expected_price_per_unit must be a valid number.",
            }, 400

    if "description" in data:
        crop.description = data["description"].strip() if data["description"] else None
    if "state" in data and data["state"]:
        crop.state = data["state"].strip()
    if "district" in data and data["district"]:
        crop.district = data["district"].strip()

    if "status" in data and data["status"].strip().lower() in CropListing.VALID_STATUSES:
        crop.status = data["status"].strip().lower()

    db.session.commit()

    return {
        "message": "Crop listing updated successfully.",
        "crop": crop.to_dict(),
    }, 200


def delete_crop_listing(crop_id: int, farmer_id: int) -> Tuple[Dict[str, Any], int]:
    """Delete a crop listing with ownership protection.

    Args:
        crop_id: ID of the listing to delete.
        farmer_id: ID of the requesting farmer.

    Returns:
        Tuple of (response_dict, status_code).
    """
    crop = db.session.get(CropListing, crop_id)
    if not crop:
        return {"error": "Not Found", "message": "Crop listing not found."}, 404

    if crop.farmer_id != farmer_id:
        return {
            "error": "Forbidden",
            "message": "You are not authorized to delete another farmer's crop listing.",
        }, 403

    if crop.status == "sold":
        return {
            "error": "Bad Request",
            "message": "Cannot delete a crop listing that has already been completed/sold.",
        }, 400

    db.session.delete(crop)
    db.session.commit()

    return {"message": "Crop listing deleted successfully."}, 200


def add_crop_images(
    crop_id: int,
    farmer_id: int,
    files: List[Any],
) -> Tuple[Dict[str, Any], int]:
    """Upload and attach images to an existing crop listing.

    Args:
        crop_id: ID of the crop listing.
        farmer_id: ID of the requesting farmer.
        files: List of FileStorage objects.

    Returns:
        Tuple of (response_dict, status_code).
    """
    crop = db.session.get(CropListing, crop_id)
    if not crop:
        return {"error": "Not Found", "message": "Crop listing not found."}, 404

    if crop.farmer_id != farmer_id:
        return {
            "error": "Forbidden",
            "message": "You are not authorized to upload images to another farmer's listing.",
        }, 403

    if not files:
        return {"error": "Bad Request", "message": "No image files provided."}, 400

    upload_folder = current_app.config.get("UPLOAD_FOLDER", "uploads")
    uploaded_count = 0

    has_existing_primary = any(img.is_primary for img in crop.images)

    for file in files:
        if file and file.filename and allowed_file(file.filename):
            filename, image_url = save_crop_image_file(file, upload_folder)
            crop_img = CropImage(
                crop_id=crop.id,
                image_filename=filename,
                image_url=image_url,
                is_primary=(not has_existing_primary and uploaded_count == 0),
            )
            db.session.add(crop_img)
            uploaded_count += 1

    if uploaded_count == 0:
        return {
            "error": "Bad Request",
            "message": f"No valid images found. Supported formats: {list(ALLOWED_EXTENSIONS)}.",
        }, 400

    db.session.commit()

    return {
        "message": f"Uploaded {uploaded_count} image(s) successfully.",
        "crop": crop.to_dict(),
    }, 200
