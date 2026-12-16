import json
import logging

from datetime import datetime

from django.conf import settings
from django.core.mail import send_mail
from django.db.models import Q
from django.utils import timezone

from pywebpush import webpush, WebPushException

from .models import Reminder, PushSubscription


logger = logging.getLogger(__name__)

VAPID_PRIVATE_KEY = settings.BASE_DIR / 'vapid_private.pem'

VAPID_CLAIMS = {
    'sub': f'mailto:{settings.EMAIL_HOST_USER}',
}


def send_push_notification(reminder):
    subscriptions = PushSubscription.objects.filter(
        user=reminder.user
    )

    if not subscriptions.exists():
        logger.warning(
            'No browser subscriptions found for user %s',
            reminder.user.username
        )
        return False

    if not VAPID_PRIVATE_KEY.exists():
        logger.error('VAPID private key file was not found.')
        return False

    scheduled_time = reminder.reminder_time.strftime('%I:%M %p')

    description = (
        reminder.description.strip()
        if reminder.description and reminder.description.strip()
        else 'Open LifeSync to view your reminder.'
    )

    notification_data = {
        'title': f'Reminder: {reminder.title}',
        'body': f'{description[:100]} • Due at {scheduled_time}',
        'url': '/',
        'tag': f'lifesync-reminder-{reminder.id}',
    }

    successful_delivery = False

    for subscription in subscriptions:
        try:
            webpush(
                subscription_info=subscription.subscription_info,
                data=json.dumps(notification_data),
                vapid_private_key=str(VAPID_PRIVATE_KEY),
                vapid_claims=VAPID_CLAIMS,
                ttl=3600,
            )

            successful_delivery = True

            logger.info(
                'Push notification sent for reminder %s',
                reminder.id
            )

        except WebPushException as error:
            response = getattr(error, 'response', None)

            status_code = (
                response.status_code
                if response is not None else None
            )

            response_body = (
                response.text
                if response is not None else None
            )

            response_headers = (
                dict(response.headers)
                if response is not None else None
            )

            logger.error(
                'Push failed for reminder %s. '
                'Subscription ID: %s. '
                'Error: %s. Status: %s. Body: %s. Headers: %s',
                reminder.id,
                subscription.id,
                str(error),
                status_code,
                response_body,
                response_headers,
                exc_info=True,
            )

            if status_code in (404, 410):
                logger.warning(
                    'Deleting expired subscription %s',
                    subscription.id
                )
                subscription.delete()

        except Exception as error:
            logger.exception(
                'Unexpected push error for reminder %s. '
                'Subscription ID: %s. Error: %s',
                reminder.id,
                subscription.id,
                str(error),
            )

    return successful_delivery


def send_email_notification(reminder):
    recipient_email = reminder.user.email

    if not recipient_email:
        logger.warning(
            'User %s has no registered email address.',
            reminder.user.username
        )
        return False

    subject = f'LifeSync Reminder: {reminder.title}'

    message = (
        f'Hello {reminder.user.username},\n\n'
        f'Here is your reminder from LifeSync.\n\n'
        f'Reminder: {reminder.title}\n'
        f'Description: {reminder.description or "No description provided."}\n'
        f'Date: {reminder.reminder_date}\n'
        f'Time: {reminder.reminder_time.strftime("%I:%M %p")}\n\n'
        f'Open LifeSync to manage your reminder.\n\n'
        f'Team LifeSync'
    )

    try:
        result = send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient_email],
            fail_silently=False,
        )

        if result == 1:
            logger.info(
                'Email reminder sent for reminder %s',
                reminder.id
            )
            return True

        return False

    except Exception:
        logger.exception(
            'Email notification failed for reminder %s',
            reminder.id
        )
        return False


def check_due_reminders():
    current_time = timezone.localtime(timezone.now())

    reminders = Reminder.objects.filter(
        is_completed=False
    ).filter(
        Q(push_notification_sent=False)
        | Q(email_notification_sent=False)
    ).select_related('user')

    processed_count = 0

    for reminder in reminders:
        scheduled_datetime = datetime.combine(
            reminder.reminder_date,
            reminder.reminder_time
        )

        scheduled_datetime = timezone.make_aware(
            scheduled_datetime,
            timezone.get_current_timezone()
        )

        if scheduled_datetime > current_time:
            continue

        updated_fields = []

        if not reminder.push_notification_sent:
            if send_push_notification(reminder):
                reminder.push_notification_sent = True
                updated_fields.append('push_notification_sent')

        if not reminder.email_notification_sent:
            if send_email_notification(reminder):
                reminder.email_notification_sent = True
                updated_fields.append('email_notification_sent')

        if (
            reminder.push_notification_sent
            and reminder.email_notification_sent
        ):
            reminder.notification_sent = True
            updated_fields.append('notification_sent')

        if updated_fields:
            reminder.save(update_fields=updated_fields)
            processed_count += 1

    logger.info(
        'Reminder check completed. Updated %s reminder(s).',
        processed_count
    )

    return processed_count