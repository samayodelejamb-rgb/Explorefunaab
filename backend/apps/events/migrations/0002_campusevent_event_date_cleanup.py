from django.core.cache import cache
from django.db import migrations, models

PAST_SEEDED_EVENT_TITLES = [
    "TechFest 2026",
    "Food Festival",
    "Inter-College Football",
    "Career Fair 2026",
    "Hall Week: Amosun Hall",
    "Agric Economics Dept Dinner",
]


def remove_past_seeded_events(apps, schema_editor):
    CampusEvent = apps.get_model("events", "CampusEvent")
    CampusEvent.objects.filter(title__in=PAST_SEEDED_EVENT_TITLES).delete()
    cache.clear()


class Migration(migrations.Migration):

    dependencies = [
        ("events", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="campusevent",
            name="event_date",
            field=models.DateField(blank=True, db_index=True, null=True),
        ),
        migrations.RunPython(remove_past_seeded_events, migrations.RunPython.noop),
    ]
