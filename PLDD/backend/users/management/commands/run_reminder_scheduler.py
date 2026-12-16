
import logging

from django.core.management.base import BaseCommand
from apscheduler.schedulers.blocking import BlockingScheduler
from apscheduler.triggers.interval import IntervalTrigger
from django.utils import timezone

from users.notification_service import check_due_reminders


logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Run the LifeSync background reminder scheduler.'

    def handle(self, *args, **options):
        self.stdout.write(
            self.style.SUCCESS(
                'LifeSync reminder scheduler started.'
            )
        )

        scheduler = BlockingScheduler(
            timezone=timezone.get_current_timezone()
        )

        def reminder_job():
            try:
                self.stdout.write(
                    f'Checking reminders at {timezone.localtime()}'
                )

                check_due_reminders()

            except Exception:
                logger.exception(
                    'An error occurred while checking reminders.'
                )

        # Check immediately when the scheduler starts.
        reminder_job()

        # Check for due reminders every 30 seconds.
        scheduler.add_job(
            reminder_job,
            trigger=IntervalTrigger(seconds=30),
            id='lifesync_reminder_checker',
            replace_existing=True,
            max_instances=1,
            coalesce=True,
        )

        try:
            scheduler.start()

        except KeyboardInterrupt:
            self.stdout.write(
                self.style.WARNING(
                    'LifeSync reminder scheduler stopped.'
                )
            )

            scheduler.shutdown()
