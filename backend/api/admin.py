from django.contrib import admin
from .models import User, Project, Timesheet, Notification

admin.site.register(User)
admin.site.register(Project)
admin.site.register(Timesheet)
admin.site.register(Notification)
