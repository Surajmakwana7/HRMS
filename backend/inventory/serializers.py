from rest_framework import serializers

from rest_framework.validators import UniqueValidator

from accounts.models import Employee

from .models import Asset, AssetModel, Brand, Item, Supplier


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = "__all__"


def _title(model):
    """The screens call `name` `title`, on both the way in and the way out."""
    return serializers.CharField(source="name", validators=[
        UniqueValidator(model.objects.all(), message="This title already exists.")])


class SupplierSerializer(serializers.ModelSerializer):
    title = _title(Supplier)
    contact = serializers.CharField(source="contact_number", required=False, allow_blank=True)

    class Meta:
        model = Supplier
        exclude = ["name", "contact_number"]


class ItemSerializer(serializers.ModelSerializer):
    title = _title(Item)
    brand_ids = serializers.PrimaryKeyRelatedField(
        source="brands", many=True, required=False, write_only=True,
        queryset=Brand.objects.all())
    assets_brands = BrandSerializer(source="brands", many=True, read_only=True)

    class Meta:
        model = Item
        exclude = ["name", "brands"]


class AssetModelSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="name")
    brand_id = serializers.PrimaryKeyRelatedField(
        source="brand", queryset=Brand.objects.all(), required=False, allow_null=True)
    item_id = serializers.PrimaryKeyRelatedField(
        source="item", queryset=Item.objects.all(), required=False, allow_null=True)
    assets_brand = BrandSerializer(source="brand", read_only=True)
    assets_item = ItemSerializer(source="item", read_only=True)

    class Meta:
        model = AssetModel
        exclude = ["name", "brand", "item"]

    def validate(self, data):
        name = data.get("name", getattr(self.instance, "name", None))
        brand = data.get("brand", getattr(self.instance, "brand", None))
        clash = AssetModel.objects.filter(name=name, brand=brand)
        if self.instance:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError("This model already exists for that brand.")
        return data


def _link(source, model):
    return serializers.PrimaryKeyRelatedField(
        source=source, queryset=model.objects.all(), required=False, allow_null=True)


class AssetSerializer(serializers.ModelSerializer):
    model_id = _link("model", AssetModel)
    item_id = _link("item", Item)
    brand_id = _link("brand", Brand)
    supplier_id = _link("supplier", Supplier)
    parent_id = _link("parent", Asset)
    employee_id = _link("assigned_to", Employee)
    warranty_date = serializers.DateField(source="warranty_end_date", required=False,
                                          allow_null=True)
    assign_date_to_emp = serializers.DateField(source="assigned_at", read_only=True)
    assets_model = AssetModelSerializer(source="model", read_only=True)
    assets_item = ItemSerializer(source="item", read_only=True)
    assets_brand = BrandSerializer(source="brand", read_only=True)
    assets_supplier = SupplierSerializer(source="supplier", read_only=True)
    employee = serializers.SerializerMethodField()
    parent = serializers.SerializerMethodField()
    child = serializers.SerializerMethodField()

    class Meta:
        model = Asset
        exclude = ["model", "item", "brand", "supplier", "assigned_to", "assigned_at",
                   "warranty_end_date"]
        read_only_fields = ["invoice_images", "item_images"]

    def get_employee(self, obj):
        e = obj.assigned_to
        return {"id": e.id, "first_name": e.first_name, "last_name": e.last_name} if e else None

    def get_parent(self, obj):
        return {"id": obj.parent_id, "title": obj.parent.title} if obj.parent else None

    def get_child(self, obj):
        return [{"id": c.id, "title": c.title, "status": c.status, "parent_id": obj.id,
                 "serial_number": c.serial_number, "is_parent": False}
                for c in obj.children.all() if c.is_active] if obj.is_parent else []
