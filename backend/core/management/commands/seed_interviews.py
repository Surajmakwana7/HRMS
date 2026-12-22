from datetime import date, timedelta

from django.core.management.base import BaseCommand

from accounts.models import Employee
from recruitment.models import Interview


class Command(BaseCommand):
    help = "Seed a small recruitment pipeline for the demo accounts."

    def handle(self, *args, **options):
        interviewer = Employee.objects.filter(user__username="admin").first()
        today = date.today()

        rows = [
            ("Ananya Deshpande", "ananya.d@example.com", "+91 98200 11234",
             "React", today + timedelta(days=3), "Shortlisted", ""),
            ("Rahul Menon", "rahul.menon@example.com", "+91 99300 44556",
             "Django", today + timedelta(days=5), "Shortlisted", ""),
            ("Fatima Sheikh", "fatima.s@example.com", "+91 97600 77881",
             "QA Automation", today - timedelta(days=4), "Offered",
             "Strong on test design; made an offer."),
            ("Vikram Rao", "vikram.rao@example.com", "+91 90400 23311",
             "DevOps", today - timedelta(days=9), "Rejected",
             "Good breadth, thin on Kubernetes."),
            ("Neha Kulkarni", "neha.k@example.com", "+91 93100 55220",
             "UI/UX", today - timedelta(days=2), "Contact in Future",
             "Waiting on the portfolio review."),
        ]

        made = 0
        for name, email, phone, tech, when, status, review in rows:
            Interview.objects.create(
                name=name, email=email, contact_number=phone,
                main_technology=tech, interview_date=when,
                status=status, review=review, interviewer=interviewer)
            made += 1

        self.stdout.write(f"seeded {made} interviews")
