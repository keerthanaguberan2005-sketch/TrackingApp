from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, default='employee')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'users'

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    def __str__(self):
        return self.email


class Project(models.Model):
    project_name = models.CharField(max_length=120)
    description = models.TextField(blank=True)

    class Meta:
        db_table = 'projects'

    def __str__(self):
        return self.project_name


class Timesheet(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='timesheets')
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='timesheets')
    task_description = models.TextField()
    work_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    total_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'timesheets'
        unique_together = ('user', 'work_date', 'project', 'task_description')


class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    message = models.TextField()

    class Meta:
        db_table = 'notifications'
    notification_type = models.CharField(max_length=40, default='info')
    status = models.CharField(max_length=20, default='unread')
    created_at = models.DateTimeField(auto_now_add=True)
