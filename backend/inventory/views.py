"""Assets and their catalogue.

Catalogue entities are plain CRUD. Assets carry one piece of behaviour:
assigning one to an employee also moves its status, so the two can never
disagree.
"""

from django.utils import timezone
from django.core.files.storage import default_storage
from django.db.models import Q, Value
from django.db.models.functions import Concat
from rest_framework.decorators import api_view

from core.crud import collection_view, detail_view, ids_from, list_view
from core.envelope import fail, ok

from .models import Asset, AssetModel, Brand, Item, Supplier
from .serializers import (
    AssetModelSerializer,
    AssetSerializer,
    BrandSerializer,
    ItemSerializer,
    SupplierSerializer,
)

ACTIVE = {"is_active": True}

brand_list = list_view(Brand, BrandSerializer, search=["name"], sort=["name", "createdAt"],
                       ordering="name", base_filter=ACTIVE)
brand_collection = collection_view(Brand, BrandSerializer, "brand")
brand_detail = detail_view(Brand, BrandSerializer, "brand")

supplier_list = list_view(Supplier, SupplierSerializer, search=["name", "email"],
                          sort=["name", "createdAt"], ordering="name", base_filter=ACTIVE)
supplier_collection = collection_view(Supplier, SupplierSerializer, "supplier")
supplier_detail = detail_view(Supplier, SupplierSerializer, "supplier")

item_list = list_view(Item, ItemSerializer, search=["name"], sort=["name", "createdAt"],
                      ordering="name", base_filter=ACTIVE)
item_collection = collection_view(Item, ItemSerializer, "item")
item_detail = detail_view(Item, ItemSerializer, "item")

model_list = list_view(AssetModel, AssetModelSerializer, search=["name"],
                       sort=["name", "createdAt"], ordering="name", base_filter=ACTIVE,
                       filters=["brand_id", "item_id"])
model_collection = collection_view(AssetModel, AssetModelSerializer, "model")
model_detail = detail_view(AssetModel, AssetModelSerializer, "model")

def _assigned_to(name):
    """The User filter sends "first last", lower-cased."""
    return Q(pk__in=Asset.objects.annotate(who=Concat(
        "assigned_to__first_name", Value(" "), "assigned_to__last_name"))
        .filter(who__icontains=name).values("pk"))


asset_list = list_view(Asset, AssetSerializer,
                       search=["title", "asset_code", "serial_number", "notes"],
                       sort=["title", "asset_code", "status", "serial_number", "purchase_date",
                             "purchase_price", "final_price", "location", "createdAt"],
                       base_filter=ACTIVE,
                       filters={**{name: name for name in (
                           "status", "assigned_to_id", "brand_id", "item_id",
                           "supplier_id", "model_id")},
                           "user": _assigned_to, "employee": _assigned_to,
                           "model": "model__name", "brand": "brand__name"})


def _save_asset(request, asset=None):
    """The dialog posts multipart, so an empty picker is "", "null" or "undefined"."""
    data = {}
    for key, value in request.data.items():
        if key in ("item_images", "invoice_images", "old_item_images", "old_invoice_images"):
            continue
        if value in ("", "null", "undefined"):
            # Blank clears a text field, but means "none" for ids, dates and prices.
            field = AssetSerializer().fields.get(key)
            value = None if getattr(field, "allow_null", False) else ""
        data[key] = value

    serializer = AssetSerializer(asset, data=data, partial=asset is not None)
    serializer.is_valid(raise_exception=True)
    before = asset.assigned_to_id if asset else None
    asset = serializer.save()
    if asset.assigned_to_id != before:
        asset.assigned_at = timezone.localdate() if asset.assigned_to_id else None

    form = request.data if hasattr(request.data, "getlist") else None
    for kind in ("item_images", "invoice_images"):
        fresh = [request.build_absolute_uri(default_storage.url(
            default_storage.save(f"assets/{f.name}", f))) for f in request.FILES.getlist(kind)]
        # The edit dialog sends back the ones to keep; other callers send neither.
        if form is not None and "item_id" in form:
            kept = [u for u in getattr(asset, kind) if u in form.getlist(f"old_{kind}")]
        else:
            kept = getattr(asset, kind)
        setattr(asset, kind, kept + fresh)
    asset.save()
    return ok({"assets": AssetSerializer(asset).data}, message="Asset saved successfully.")


@api_view(["POST", "DELETE"])
def asset_collection(request):
    """Create an asset, or retire the ticked rows."""
    if request.method == "POST":
        return _save_asset(request)
    ids = ids_from(request)
    Asset.objects.filter(parent_id__in=ids).update(parent=None)
    if not Asset.objects.filter(pk__in=ids, is_active=True).update(is_active=False):
        return fail("Asset not found.", 404)
    return ok({"deleted_id": ids}, message="Asset deleted successfully.")


@api_view(["GET", "PUT", "DELETE"])
def asset_detail(request, pk):
    asset = Asset.objects.filter(pk=pk, is_active=True).first()
    if asset is None:
        return fail("Asset not found.", 404)
    if request.method == "PUT":
        return _save_asset(request, asset)
    if request.method == "DELETE":
        asset.is_active = False
        asset.save(update_fields=["is_active", "updatedAt"])
        return ok(message="Asset deleted successfully.")
    return ok({"assets": AssetSerializer(asset).data})


@api_view(["POST"])
def assign_asset(request):
    asset = Asset.objects.filter(pk=request.data.get("id")).first()
    if asset is None:
        return fail("Asset not found.", 404)
    asset.assigned_to_id = request.data.get("employee_id") or None
    asset.assigned_at = timezone.localdate() if asset.assigned_to_id else None
    asset.status = "inuse" if asset.assigned_to_id else "instock"
    asset.save()
    return ok({"assets": AssetSerializer(asset).data}, message="Asset updated successfully.")
