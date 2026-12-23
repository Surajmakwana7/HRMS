"""Company assets and the catalogue behind them."""

from django.db import models

from accounts.models import Employee, TimeStamped


class Brand(TimeStamped):
    name = models.CharField(max_length=120, unique=True)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Supplier(TimeStamped):
    name = models.CharField(max_length=160, unique=True)
    contact_number = models.CharField(max_length=32, blank=True, default="")
    email = models.EmailField(max_length=254, blank=True, default="")
    address = models.TextField(blank=True, default="")
    website = models.CharField(max_length=200, blank=True, default="")
    gst_number = models.CharField(max_length=40, blank=True, default="")
    pan_number = models.CharField(max_length=40, blank=True, default="")
    cin_number = models.CharField(max_length=40, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Item(TimeStamped):
    """A kind of asset: laptop, monitor, chair."""

    name = models.CharField(max_length=120, unique=True)
    description = models.TextField(blank=True, default="")
    code = models.CharField(max_length=60, blank=True, default="")
    brands = models.ManyToManyField(Brand, blank=True, related_name="items")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class AssetModel(TimeStamped):
    """A specific model of an item from a brand, e.g. MacBook Pro 14 M3."""

    name = models.CharField(max_length=160)
    brand = models.ForeignKey(Brand, null=True, blank=True, on_delete=models.SET_NULL,
                              related_name="models")
    item = models.ForeignKey(Item, null=True, blank=True, on_delete=models.SET_NULL,
                             related_name="models")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("name", "brand")]

    def __str__(self):
        return self.name


class Asset(TimeStamped):
    # The status picker's own ids: instock, inuse, repairing, destroyed, archived...
    title = models.CharField(max_length=200, blank=True, default="")
    # A parent is a workstation that groups the assets on one desk.
    is_parent = models.BooleanField(default=False)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL,
                               related_name="children")
    mac_address = models.CharField(max_length=60, blank=True, default="")
    ip_address = models.CharField(max_length=60, blank=True, default="")
    invoice_number = models.CharField(max_length=120, blank=True, default="")
    location = models.CharField(max_length=60, blank=True, default="")
    invoice_images = models.JSONField(default=list, blank=True)
    item_images = models.JSONField(default=list, blank=True)
    tax = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    cgst_per = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    sgst_per = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    igst_per = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    final_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    asset_code = models.CharField(max_length=60, blank=True, default="")
    serial_number = models.CharField(max_length=120, blank=True, default="")
    model = models.ForeignKey(AssetModel, null=True, blank=True, on_delete=models.SET_NULL,
                              related_name="assets")
    item = models.ForeignKey(Item, null=True, blank=True, on_delete=models.SET_NULL,
                             related_name="assets")
    brand = models.ForeignKey(Brand, null=True, blank=True, on_delete=models.SET_NULL,
                              related_name="assets")
    supplier = models.ForeignKey(Supplier, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="assets")

    assigned_to = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                    related_name="assets")
    assigned_at = models.DateField(null=True, blank=True)

    purchase_date = models.DateField(null=True, blank=True)
    purchase_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    warranty_end_date = models.DateField(null=True, blank=True)

    status = models.CharField(max_length=20, default="instock")
    notes = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-createdAt"]
        indexes = [models.Index(fields=["status"]),
                   models.Index(fields=["assigned_to"])]

    def __str__(self):
        return self.asset_code or self.serial_number or f"asset#{self.pk}"
