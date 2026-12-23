from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Employee, User


class ScreenPayloadTests(TestCase):
    def setUp(self):
        self.user = User.objects.create(username="admin", is_admin=True)
        self.me = Employee.objects.create(first_name="Ada", last_name="Ray", user=self.user)

    def send(self, method, path, data=None, fmt="json", expect=200):
        client = APIClient()
        client.force_authenticate(self.user)
        args = {} if method == "get" else {"format": fmt}
        response = getattr(client, method)(f"/api/{path}", data, **args)
        self.assertEqual(response.status_code, expect, response.content[:300])
        return response.json()

    def test_catalogue_and_asset_screens(self):
        brand = self.send("post", "brand", {"name": "Dell", "description": "d"})["brand"]
        self.assertEqual(brand["description"], "d")
        item = self.send("post", "item", {"title": "Laptop", "description": "", "code": "LP",
                                          "brand_ids": [brand["id"]]})["item"]
        self.assertEqual((item["title"], item["assets_brands"][0]["name"]), ("Laptop", "Dell"))
        self.send("post", "item", {"title": "Laptop"}, expect=400)
        ids = {"item_id": item["id"], "brand_id": brand["id"]}
        model = self.send("post", "model", {"title": "XPS", **ids})["model"]
        self.send("post", "model", {"title": "XPS", **ids}, expect=400)
        supplier = self.send("post", "supplier", {
            "title": "Shop", "contact": "99", "gst_number": "G1", "notes": "n"})["supplier"]
        self.assertEqual((supplier["contact"], supplier["gst_number"]), ("99", "G1"))

        desk = self.send("post", "assets", {
            "title": "Desk 1", "status": "inuse", "employee_id": self.me.id,
            "is_parent": "true", "mac_address": "m", "ip_address": "1.1.1.1"})["assets"]
        self.assertEqual(desk["employee"]["first_name"], "Ada")
        asset = self.send("post", "assets", {
            "title": "Laptop", **ids, "model_id": model["id"], "supplier_id": supplier["id"],
            "serial_number": "S1", "purchase_date": "2026-01-02", "purchase_price": "10",
            "tax": "", "cgst_per": "", "final_price": "12", "warranty_date": "",
            "status": "instock", "parent_id": desk["id"], "employee_id": "",
            "location": "rajkot", "is_parent": "false", "notes": ""}, fmt="multipart")["assets"]
        self.assertEqual((asset["assets_model"]["title"], asset["tax"]), ("XPS", None))
        self.assertEqual(self.send("get", f"assets/{desk['id']}")["assets"]["child"][0]["id"],
                         asset["id"])
        for query in ("model=XPS", "brand=Dell", "q=S1"):
            self.assertEqual(self.send("get", f"assets/?{query}")["count"], 1, query)
        self.assertEqual(self.send("get", "assets/?employee=ada ray")["count"], 1)
        self.send("put", f"assets/{asset['id']}", {"parent_id": "null", "status": "instock"},
                  fmt="multipart")
        self.assertEqual(self.send("delete", "assets", {"id": [asset["id"], desk["id"]]})
                         ["deleted_id"], [asset["id"], desk["id"]])
