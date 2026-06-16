from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = 'Simulate reminder notifications for the day'

    def handle(self, *args, **options):
        reminders = [
            '09:00 AM - Work start reminder: log your first task.',
            '01:00 PM - Lunch reminder: take a break and update your status.',
            '05:30 PM - End of day reminder: complete required hours.',
            '07:00 PM - Missing timesheet alert: finalize your daily log.',
        ]
        for reminder in reminders:
            self.stdout.write(self.style.WARNING(reminder))
