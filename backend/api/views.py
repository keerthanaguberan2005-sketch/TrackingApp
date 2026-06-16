from django.contrib.auth import get_user_model
from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Notification, Project, Timesheet
from .serializers import (
    NotificationSerializer,
    ProjectSerializer,
    RegisterSerializer,
    TimesheetSerializer,
    UserSerializer,
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = (permissions.AllowAny,)


class LoginView(TokenObtainPairView):
    permission_classes = (permissions.AllowAny,)


class LogoutView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        return Response({'detail': 'Logged out successfully'}, status=status.HTTP_200_OK)


class UserListView(generics.ListCreateAPIView):
    queryset = User.objects.order_by('-id')
    serializer_class = UserSerializer
    permission_classes = (permissions.AllowAny,)


class ProjectListView(generics.ListCreateAPIView):
    queryset = Project.objects.order_by('id')
    serializer_class = ProjectSerializer
    permission_classes = (permissions.AllowAny,)


class ProjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    permission_classes = (permissions.AllowAny,)


class TimesheetListView(generics.ListCreateAPIView):
    serializer_class = TimesheetSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated:
            return Timesheet.objects.filter(user=self.request.user).order_by('-work_date')
        return Timesheet.objects.order_by('-work_date')

    def perform_create(self, serializer):
        user = self.request.user if self.request.user and self.request.user.is_authenticated else None
        serializer.save(user=user or User.objects.order_by('id').first())


class TimesheetDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TimesheetSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated:
            return Timesheet.objects.filter(user=self.request.user)
        return Timesheet.objects.all()


class NotificationListView(generics.ListCreateAPIView):
    serializer_class = NotificationSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated:
            return Notification.objects.filter(user=self.request.user).order_by('-created_at')
        return Notification.objects.order_by('-created_at')

    def perform_create(self, serializer):
        user = self.request.user if self.request.user and self.request.user.is_authenticated else None
        serializer.save(user=user or User.objects.order_by('id').first())


class DashboardSummaryView(APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        today = timezone.localdate()
        week_start = today - timezone.timedelta(days=today.weekday())
        month_start = today.replace(day=1)

        total_hours = Timesheet.objects.aggregate(total=Sum('total_hours'))['total'] or 0
        today_hours = Timesheet.objects.filter(work_date=today).aggregate(total=Sum('total_hours'))['total'] or 0
        week_hours = Timesheet.objects.filter(work_date__gte=week_start, work_date__lte=today).aggregate(total=Sum('total_hours'))['total'] or 0
        month_hours = Timesheet.objects.filter(work_date__gte=month_start, work_date__lte=today).aggregate(total=Sum('total_hours'))['total'] or 0

        return Response({
            'summary': {
                'total_hours': float(total_hours),
                'today_hours': float(today_hours),
                'week_hours': float(week_hours),
                'month_hours': float(month_hours),
                'total_projects': Project.objects.count(),
                'total_users': User.objects.count(),
                'total_entries': Timesheet.objects.count(),
            },
            'recent_entries': TimesheetSerializer(Timesheet.objects.order_by('-work_date')[:5], many=True).data,
            'notifications': NotificationSerializer(Notification.objects.order_by('-created_at')[:5], many=True).data,
        })


class ReportsView(APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request, report_type):
        qs = Timesheet.objects.filter(user=request.user)
        today = timezone.localdate()
        week_start = today - timezone.timedelta(days=today.weekday())
        month_start = today.replace(day=1)

        if report_type == 'daily':
            data = qs.filter(work_date=today)
        elif report_type == 'weekly':
            data = qs.filter(work_date__gte=week_start, work_date__lte=today)
        elif report_type == 'monthly':
            data = qs.filter(work_date__gte=month_start, work_date__lte=today)
        else:
            return Response({'detail': 'Invalid report type'}, status=400)

        total_hours = data.aggregate(total=Sum('total_hours'))['total'] or 0
        return Response({
            'report_type': report_type,
            'total_hours': float(total_hours),
            'entry_count': data.count(),
            'entries': TimesheetSerializer(data.order_by('-work_date'), many=True).data,
        })
