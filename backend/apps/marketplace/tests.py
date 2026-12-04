from django.core.management import call_command
from rest_framework.test import APITestCase
from apps.marketplace.models import Business, Product


class PublicMarketplaceCatalogTests(APITestCase):
    def test_businesses_list_includes_product_previews_and_min_price(self):
        approved = Business.objects.create(
            name="Delightsome Foodville & More",
            category="Food",
            description="Student-favourite fast food kitchen at FUNAAB Gate.",
            phone="0803 555 0101",
            location="1 Omolaja Street, Harmony Estate Road",
            verified=True,
            status=Business.Status.APPROVED,
        )
        pending = Business.objects.create(
            name="Pending Vendor",
            category="Food",
            phone="0803 555 0999",
            location="Camp",
            status=Business.Status.PENDING,
        )

        Product.objects.create(business=approved, name="Jollof Rice (Plate)", category="Rice", price_kobo=180000, stock_quantity=20, is_available=True)
        Product.objects.create(business=approved, name="Rice + Protein Combo", category="Combos", price_kobo=220000, stock_quantity=15, is_available=True)
        Product.objects.create(business=approved, name="Swallow & Soup Combo", category="Swallows", price_kobo=320000, stock_quantity=10, is_available=True)
        Product.objects.create(business=approved, name="Sold Out Special", category="Combos", price_kobo=90000, stock_quantity=0, is_available=False)
        Product.objects.create(business=pending, name="Hidden Item", category="Rice", price_kobo=100000, stock_quantity=5, is_available=True)

        biz_res = self.client.get("/api/v1/marketplace/businesses/?page_size=20")
        self.assertEqual(biz_res.status_code, 200)
        results = biz_res.data["results"]
        self.assertEqual(len(results), 1)
        row = results[0]
        self.assertEqual(row["name"], "Delightsome Foodville & More")
        self.assertEqual(row["products_count"], 3)
        self.assertEqual(row["min_price_kobo"], 180000)
        self.assertEqual(len(row["preview_products"]), 3)
        self.assertNotIn("Sold Out Special", [p["name"] for p in row["preview_products"]])

        # Search by product name should match the parent business once
        search_biz = self.client.get("/api/v1/marketplace/businesses/?search=Jollof")
        self.assertEqual(search_biz.status_code, 200)
        self.assertEqual(len(search_biz.data["results"]), 1)

    def test_public_products_endpoint_filters_and_exposes_store_context(self):
        food_biz = Business.objects.create(
            name="G-Place Food & Lounge",
            category="Food",
            phone="0803 555 0104",
            location="Ilupeju Junction, Camp",
            verified=True,
            status=Business.Status.APPROVED,
        )
        book_biz = Business.objects.create(
            name="FUNAAB Bookshop",
            category="Services",
            phone="0802 555 0112",
            location="FUNAAB Campus",
            verified=True,
            status=Business.Status.APPROVED,
        )
        Product.objects.create(business=food_biz, name="Special Beef Shawarma", category="Grills", price_kobo=300000, stock_quantity=12, is_available=True)
        Product.objects.create(business=book_biz, name="White Cotton Lab Coat", category="Lab Gear", price_kobo=650000, stock_quantity=30, is_available=True)
        Product.objects.create(business=book_biz, name="Paused Item", category="Stationery", price_kobo=50000, stock_quantity=0, is_available=False)

        all_res = self.client.get("/api/v1/marketplace/products/?page_size=50")
        self.assertEqual(all_res.status_code, 200)
        names = [p["name"] for p in all_res.data["results"]]
        self.assertEqual(len(names), 2)
        self.assertIn("Special Beef Shawarma", names)
        self.assertIn("White Cotton Lab Coat", names)
        self.assertNotIn("Paused Item", names)

        # Category & keyword filtering
        food_res = self.client.get("/api/v1/marketplace/products/?business__category=Food")
        self.assertEqual(food_res.status_code, 200)
        self.assertEqual([p["name"] for p in food_res.data["results"]], ["Special Beef Shawarma"])
        self.assertEqual(food_res.data["results"][0]["business_name"], "G-Place Food & Lounge")

        search_res = self.client.get("/api/v1/marketplace/products/?search=Lab+Coat")
        self.assertEqual(search_res.status_code, 200)
        self.assertEqual(len(search_res.data["results"]), 1)
        self.assertEqual(search_res.data["results"][0]["business_id"], str(book_biz.id))

    def test_seed_funaab_seeds_real_funaab_businesses_and_products(self):
        call_command("seed_funaab")
        delightsome = Business.objects.get(name="Delightsome Foodville & More")
        self.assertEqual(delightsome.status, Business.Status.APPROVED)
        self.assertGreaterEqual(delightsome.products.filter(is_available=True).count(), 6)

        approved = Business.objects.filter(status=Business.Status.APPROVED)
        self.assertGreaterEqual(approved.count(), 20)
        for biz in approved:
            self.assertGreater(biz.products.filter(is_available=True).count(), 0, f"{biz.name} should have seeded products")
