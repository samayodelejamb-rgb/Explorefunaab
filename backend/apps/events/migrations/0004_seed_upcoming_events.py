from django.core.cache import cache
from django.db import migrations
from apps.events.seed_data import UPCOMING_EVENTS


def seed_upcoming_events(apps, schema_editor):
    CampusEvent = apps.get_model("events", "CampusEvent")
    for item in UPCOMING_EVENTS:
        CampusEvent.objects.update_or_create(
            title=item["title"],
            defaults={k: v for k, v in item.items() if k != "title"},
        )
    cache.clear()


class Migration(migrations.Migration):

    dependencies = [
        ("events", "0003_campusevent_contact_phone"),
    ]

    operations = [
        migrations.RunPython(seed_upcoming_events, migrations.RunPython.noop),
    ]
