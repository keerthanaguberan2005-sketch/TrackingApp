from django.core.management.base import BaseCommand
from api.models import User, Project, Timesheet, Notification


class Command(BaseCommand):
    help = 'Seed sample data'

    def handle(self, *args, **options):
        if not User.objects.filter(email='admin@example.com').exists():
            User.objects.create_superuser('admin', 'admin@example.com', 'admin123')
        user, _ = User.objects.get_or_create(email='employee@example.com', defaults={'username': 'employee', 'role': 'employee'})
        user.set_password('employee123')
        user.save()
        project, _ = Project.objects.get_or_create(project_name='Internal Product', description='Sample project')
        Timesheet.objects.get_or_create(user=user, project=project, task_description='Planning sprint', work_date='2026-06-10', defaults={'start_time': '09:00:00', 'end_time': '17:30:00', 'total_hours': 8.5})
        Notification.objects.get_or_create(user=user, message='Reminder: complete your daily log', notification_type='reminder')
        self.stdout.write(self.style.SUCCESS('Seed data created.'))
