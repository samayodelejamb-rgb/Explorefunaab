from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("events", "0002_campusevent_event_date_cleanup"),
    ]

    operations = [
        migrations.AddField(
            model_name="campusevent",
            name="contact_phone",
            field=models.CharField(blank=True, default="", max_length=30),
        ),
    ]
