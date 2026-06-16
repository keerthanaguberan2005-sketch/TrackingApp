from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    DashboardSummaryView,
    LoginView,
    LogoutView,
    NotificationListView,
    ProjectDetailView,
    ProjectListView,
    RegisterView,
    ReportsView,
    TimesheetDetailView,
    TimesheetListView,
    UserListView,
)

urlpatterns = [
    path('auth/register', RegisterView.as_view(), name='register'),
    path('auth/login', LoginView.as_view(), name='login'),
    path('auth/logout', LogoutView.as_view(), name='logout'),
    path('auth/token/refresh', TokenRefreshView.as_view(), name='token_refresh'),
    path('users', UserListView.as_view(), name='users-list'),
    path('projects', ProjectListView.as_view(), name='projects'),
    path('projects/<int:pk>', ProjectDetailView.as_view(), name='projects-detail'),
    path('timesheets', TimesheetListView.as_view(), name='timesheets-list'),
    path('timesheets/<int:pk>', TimesheetDetailView.as_view(), name='timesheets-detail'),
    path('notifications', NotificationListView.as_view(), name='notifications-list'),
    path('dashboard/summary', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('reports/<str:report_type>', ReportsView.as_view(), name='reports'),
]
