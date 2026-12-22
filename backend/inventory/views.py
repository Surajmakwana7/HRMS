"""Assets and their catalogue.

Catalogue entities are plain CRUD. Assets carry one piece of behaviour:
assigning one to an employee also moves its status, so the two can never
disagree.
"""

from django.utils import timezone
from django.db.models import Q
from rest_framework.decorators import api_view

from core.crud import collection_view, detail_view, list_view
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
    return (Q(assigned_to__first_name__icontains=name)
            | Q(assigned_to__last_name__icontains=name)
            | Q(assigned_to__display_name__icontains=name))


asset_list = list_view(Asset, AssetSerializer,
                       search=["asset_code", "serial_number", "notes"],
                       sort=["asset_code", "status", "purchase_date", "createdAt"],
                       base_filter=ACTIVE,
                       filters={**{name: name for name in (
                           "status", "assigned_to_id", "brand_id", "item_id",
                           "supplier_id", "model_id")}, "user": _assigned_to})
asset_detail = detail_view(Asset, AssetSerializer, "asset")


@api_view(["POST", "DELETE"])
def asset_collection(request):
    """Create an asset, or retire one by id from the body.

    Assigning on create keeps `status` in step, so an asset is never both
    "in stock" and held by someone.
    """
    if request.method == "DELETE":
        asset = Asset.objects.filter(pk=request.data.get("id")).first()
        if asset is None:
            return fail("Asset not found.", 404)
        asset.is_active = False
        asset.status = "retired"
        asset.save(update_fields=["is_active", "status", "updatedAt"])
        return ok(message="Asset deleted successfully.")

    serializer = AssetSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    asset = serializer.save()
    _sync_assignment(asset)
    return ok({"asset": AssetSerializer(asset).data}, message="Asset added successfully.")


@api_view(["POST"])
def assign_asset(request):
    asset = Asset.objects.filter(pk=request.data.get("id")).first()
    if asset is None:
        return fail("Asset not found.", 404)

    asset.assigned_to_id = request.data.get("employee_id") or None
    asset.assigned_at = timezone.localdate() if asset.assigned_to_id else None
    _sync_assignment(asset)
    verb = "assigned" if asset.assigned_to_id else "returned"
    return ok({"asset": AssetSerializer(asset).data}, message=f"Asset {verb} successfully.")


def _sync_assignment(asset):
    if asset.assigned_to_id and asset.status == "in_stock":
        asset.status = "assigned"
    elif not asset.assigned_to_id and asset.status == "assigned":
        asset.status = "in_stock"
    asset.save(update_fields=["assigned_to", "assigned_at", "status", "updatedAt"])
