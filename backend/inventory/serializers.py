from rest_framework import serializers

from .models import Asset, AssetModel, Brand, Item, Supplier


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = "__all__"


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = "__all__"


class ItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = Item
        fields = "__all__"


class AssetModelSerializer(serializers.ModelSerializer):
    brand_id = serializers.IntegerField(required=False, allow_null=True)
    item_id = serializers.IntegerField(required=False, allow_null=True)
    brand_name = serializers.CharField(source="brand.name", read_only=True, default="")
    item_name = serializers.CharField(source="item.name", read_only=True, default="")

    class Meta:
        model = AssetModel
        exclude = ["brand", "item"]


class AssetSerializer(serializers.ModelSerializer):
    model_id = serializers.IntegerField(required=False, allow_null=True)
    item_id = serializers.IntegerField(required=False, allow_null=True)
    brand_id = serializers.IntegerField(required=False, allow_null=True)
    supplier_id = serializers.IntegerField(required=False, allow_null=True)
    assigned_to_id = serializers.IntegerField(required=False, allow_null=True)

    model_name = serializers.CharField(source="model.name", read_only=True, default="")
    brand_name = serializers.CharField(source="brand.name", read_only=True, default="")
    item_name = serializers.CharField(source="item.name", read_only=True, default="")
    supplier_name = serializers.CharField(source="supplier.name", read_only=True, default="")
    assigned_to_name = serializers.SerializerMethodField()

    class Meta:
        model = Asset
        exclude = ["model", "item", "brand", "supplier", "assigned_to"]

    def get_assigned_to_name(self, obj):
        if obj.assigned_to is None:
            return ""
        return obj.assigned_to.display_name or obj.assigned_to.full_name
