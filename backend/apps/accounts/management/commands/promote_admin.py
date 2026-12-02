from django.core.management.base import BaseCommand, CommandError
from django.db import DatabaseError, connection
from apps.accounts.models import UserProfile


class Command(BaseCommand):
    help = "Promotes an existing UserProfile (by email) to Platform Admin."

    def add_arguments(self, parser):
        parser.add_argument("email", type=str, help="Email of the user who signed up via Neon Auth")

    def _provision_from_neon_auth(self, email: str):
        try:
            with connection.cursor() as cursor:
                cursor.execute(
                    'SELECT id, email, name FROM neon_auth."user" WHERE LOWER(email) = %s LIMIT 1',
                    [email],
                )
                row = cursor.fetchone()
        except DatabaseError:
            return None

        if not row:
            return None

        auth_user_id, neon_email, neon_name = row
        clean_email = (neon_email or email).strip().lower()
        profile, _ = UserProfile.objects.get_or_create(
            auth_user_id=auth_user_id,
            defaults={
                "email": clean_email,
                "full_name": neon_name or clean_email.split("@")[0] or "FUNAAB User",
                "role": UserProfile.Role.STUDENT,
                "status": UserProfile.Status.ACTIVE,
            },
        )
        return profile

    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        profile = UserProfile.objects.filter(email__iexact=email).first()
        if not profile:
            profile = self._provision_from_neon_auth(email)
        if not profile:
            raise CommandError(
                f"No UserProfile found for '{email}'. Sign up via the app and make at least one authenticated API request first."
            )
        profile.role = UserProfile.Role.ADMIN
        profile.status = UserProfile.Status.ACTIVE
        profile.save(update_fields=["role", "status", "updated_at"])
        self.stdout.write(self.style.SUCCESS(f"Promoted {profile.full_name} ({profile.email}) to Platform Admin."))
