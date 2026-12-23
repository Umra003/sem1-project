
from datetime import timedelta
from decimal import Decimal

from django.db.models import Sum, Count
from django.utils import timezone

from .models import (
    Task,
    Goal,
    Expense,
    StudySession,
    Event,
    Reminder,
)


def money(value):
    """Convert Decimal values into JSON-friendly numbers."""
    return round(float(value or Decimal('0.00')), 2)


def build_intelligence(user):
    """Generate personalised insights from the logged-in user's records."""

    today = timezone.localdate()
    three_days_later = today + timedelta(days=3)

    # 1. FETCH USER DATA
    tasks = Task.objects.filter(user=user)
    goals = Goal.objects.filter(user=user)
    expenses = Expense.objects.filter(user=user)
    study_sessions = StudySession.objects.filter(user=user)
    events = Event.objects.filter(user=user)
    reminders = Reminder.objects.filter(user=user)

    # 2. TASK ANALYSIS
    total_tasks = tasks.count()
    completed_tasks = tasks.filter(is_completed=True).count()
    pending_tasks = tasks.filter(is_completed=False)

    overdue_tasks = pending_tasks.filter(due_date__lt=today)
    tasks_due_soon = pending_tasks.filter(
        due_date__gte=today,
        due_date__lte=three_days_later,
    )

    overdue_count = overdue_tasks.count()
    due_soon_count = tasks_due_soon.count()
    pending_count = pending_tasks.count()

    completion_rate = (
        round(completed_tasks / total_tasks * 100)
        if total_tasks else 0
    )

    priority_order = {'High': 1, 'Medium': 2, 'Low': 3}

    recommended_tasks = list(pending_tasks)

    recommended_tasks.sort(
        key=lambda task: (
            task.due_date is None,
            task.due_date or today + timedelta(days=36500),
            priority_order.get(task.priority, 4),
        )
    )

    # 3. GOAL ANALYSIS
    active_goals = goals.filter(is_completed=False)
    completed_goals = goals.filter(is_completed=True)

    active_goal_count = active_goals.count()
    completed_goal_count = completed_goals.count()

    goal_progress_total = (
        active_goals.aggregate(total=Sum('progress'))['total'] or 0
    )

    average_goal_progress = (
        round(goal_progress_total / active_goal_count)
        if active_goal_count else 0
    )

    overdue_goal_count = active_goals.filter(
        target_date__lt=today
    ).count()

    # 4. EXPENSE AND INCOME ANALYSIS
    first_day_this_month = today.replace(day=1)
    last_day_previous_month = first_day_this_month - timedelta(days=1)
    first_day_previous_month = last_day_previous_month.replace(day=1)

    current_month_expenses = expenses.filter(
        transaction_type='Expense',
        date__gte=first_day_this_month,
        date__lte=today,
    )

    current_month_income_records = expenses.filter(
        transaction_type='Income',
        date__gte=first_day_this_month,
        date__lte=today,
    )

    # Compare the same number of elapsed days in the previous month.
    previous_comparison_end = min(
        last_day_previous_month,
        first_day_previous_month + timedelta(days=today.day - 1),
    )

    previous_month_expenses = expenses.filter(
        transaction_type='Expense',
        date__gte=first_day_previous_month,
        date__lte=previous_comparison_end,
    )

    current_month_total = (
        current_month_expenses.aggregate(total=Sum('amount'))['total']
        or Decimal('0.00')
    )

    previous_month_total = (
        previous_month_expenses.aggregate(total=Sum('amount'))['total']
        or Decimal('0.00')
    )

    current_month_income = (
        current_month_income_records.aggregate(total=Sum('amount'))['total']
        or Decimal('0.00')
    )

    monthly_balance = current_month_income - current_month_total

    category_breakdown = list(
        current_month_expenses.values('category')
        .annotate(total=Sum('amount'))
        .order_by('-total')
    )

    highest_expense_category = (
        category_breakdown[0] if category_breakdown else None
    )

    expense_change_percent = None

    if previous_month_total > 0:
        expense_change_percent = round(
            float(
                (current_month_total - previous_month_total)
                / previous_month_total * 100
            ),
            1,
        )

    # 5. STUDY ANALYSIS
    week_start = today - timedelta(days=6)
    previous_week_start = today - timedelta(days=13)
    previous_week_end = today - timedelta(days=7)

    current_week_sessions = study_sessions.filter(
        study_date__gte=week_start,
        study_date__lte=today,
    )

    previous_week_sessions = study_sessions.filter(
        study_date__gte=previous_week_start,
        study_date__lte=previous_week_end,
    )

    current_week_minutes = (
        current_week_sessions.aggregate(total=Sum('duration_minutes'))['total']
        or 0
    )

    previous_week_minutes = (
        previous_week_sessions.aggregate(total=Sum('duration_minutes'))['total']
        or 0
    )

    study_days = current_week_sessions.values(
        'study_date'
    ).distinct().count()

    study_session_count = current_week_sessions.count()

    average_session_minutes = (
        round(current_week_minutes / study_session_count)
        if study_session_count else 0
    )

    subject_breakdown = list(
        current_week_sessions.values('subject')
        .annotate(
            total_minutes=Sum('duration_minutes'),
            sessions=Count('id'),
        )
        .order_by('-total_minutes')
    )

    top_study_subject = (
        subject_breakdown[0] if subject_breakdown else None
    )

    study_change_percent = None

    if previous_week_minutes > 0:
        study_change_percent = round(
            (
                (current_week_minutes - previous_week_minutes)
                / previous_week_minutes
            ) * 100,
            1,
        )

    # 6. EVENT ANALYSIS
    upcoming_events = events.filter(
        event_date__gte=today,
        event_date__lte=three_days_later,
    )

    upcoming_event_count = upcoming_events.count()

    # 7. REMINDER ANALYSIS
    pending_reminders = reminders.filter(is_completed=False)

    overdue_reminders = pending_reminders.filter(
        reminder_date__lt=today
    )

    reminders_today = pending_reminders.filter(
        reminder_date=today
    )

    overdue_reminder_count = overdue_reminders.count()
    reminders_today_count = reminders_today.count()

    # 8. ALERTS
    alerts = []

    if overdue_count:
        alerts.append({
            'type': 'task',
            'severity': 'high',
            'title': 'Overdue tasks',
            'message': (
                f'You have {overdue_count} unfinished task(s) '
                'past their deadline.'
            ),
            'count': overdue_count,
        })

    if due_soon_count:
        alerts.append({
            'type': 'task',
            'severity': 'medium',
            'title': 'Upcoming deadlines',
            'message': (
                f'{due_soon_count} task(s) are due within '
                'the next three days.'
            ),
            'count': due_soon_count,
        })

    if overdue_goal_count:
        alerts.append({
            'type': 'goal',
            'severity': 'medium',
            'title': 'Goal deadlines passed',
            'message': (
                f'{overdue_goal_count} active goal(s) '
                'have passed their target date.'
            ),
            'count': overdue_goal_count,
        })

    if overdue_reminder_count:
        alerts.append({
            'type': 'reminder',
            'severity': 'high',
            'title': 'Missed reminders',
            'message': (
                f'You have {overdue_reminder_count} unfinished '
                'reminder(s) from previous days.'
            ),
            'count': overdue_reminder_count,
        })

    if expense_change_percent is not None and expense_change_percent > 0:
        alerts.append({
            'type': 'expense',
            'severity': 'medium',
            'title': 'Spending has increased',
            'message': (
                f'Your spending is {expense_change_percent}% higher '
                'than the equivalent period last month.'
            ),
            'change_percent': expense_change_percent,
        })

    # 9. INSIGHTS
    insights = []

    if total_tasks:
        insights.append({
            'type': 'productivity',
            'title': 'Task completion',
            'message': (
                f'You completed {completed_tasks} out of '
                f'{total_tasks} recorded tasks.'
            ),
            'value': completion_rate,
            'unit': '%',
        })

    if active_goal_count:
        insights.append({
            'type': 'goals',
            'title': 'Goal progress',
            'message': (
                f'Your average progress across active goals '
                f'is {average_goal_progress}%.'
            ),
            'value': average_goal_progress,
            'unit': '%',
        })

    if current_week_minutes:
        insights.append({
            'type': 'study',
            'title': 'Your learning activity',
            'message': (
                f'You studied for {round(current_week_minutes / 60, 1)} '
                'hours across the last seven days.'
            ),
            'value': round(current_week_minutes / 60, 1),
            'unit': 'hours',
        })

        insights.append({
            'type': 'study_consistency',
            'title': 'Study consistency',
            'message': (
                f'You studied on {study_days} of the last seven days '
                f'and completed {study_session_count} study session(s).'
            ),
            'study_days': study_days,
            'sessions': study_session_count,
        })

        insights.append({
            'type': 'study_duration',
            'title': 'Average study session',
            'message': (
                f'Your average recorded study session lasted '
                f'{average_session_minutes} minutes.'
            ),
            'value': average_session_minutes,
            'unit': 'minutes',
        })

    if study_change_percent is not None:
        if study_change_percent > 0:
            trend_message = (
                f'Your study time increased by {study_change_percent}% '
                'compared with the previous seven days.'
            )
        elif study_change_percent < 0:
            trend_message = (
                f'Your study time decreased by {abs(study_change_percent)}% '
                'compared with the previous seven days.'
            )
        else:
            trend_message = (
                'Your study time remained the same as the previous '
                'seven days.'
            )

        insights.append({
            'type': 'study_trend',
            'title': 'Study time trend',
            'message': trend_message,
            'change_percent': study_change_percent,
        })

    if top_study_subject:
        insights.append({
            'type': 'study_subject',
            'title': 'Most studied subject',
            'message': (
                f'{top_study_subject["subject"]} was your most studied '
                'subject during the last seven days.'
            ),
            'subject': top_study_subject['subject'],
            'minutes': top_study_subject['total_minutes'],
        })

    if highest_expense_category:
        insights.append({
            'type': 'finance',
            'title': 'Highest spending category',
            'message': (
                f'{highest_expense_category["category"]} is your '
                'highest recorded expense category this month.'
            ),
            'category': highest_expense_category['category'],
            'amount': money(highest_expense_category['total']),
        })

    if current_month_income or current_month_total:
        insights.append({
            'type': 'finance_balance',
            'title': 'Monthly cash flow',
            'message': (
                f'Your recorded income is ₹{money(current_month_income):,.2f} '
                f'and spending is ₹{money(current_month_total):,.2f}. '
                f'Your balance is ₹{money(monthly_balance):,.2f}.'
            ),
            'income': money(current_month_income),
            'expenses': money(current_month_total),
            'balance': money(monthly_balance),
        })

    # 10. RECOMMENDATIONS
    recommendations = []

    if overdue_count:
        recommendations.append({
            'type': 'task',
            'title': 'Clear overdue tasks',
            'message': (
                'Review your overdue tasks and start with the '
                'most urgent one.'
            ),
            'action': 'tasks',
        })
    elif due_soon_count:
        recommendations.append({
            'type': 'task',
            'title': 'Prepare for upcoming deadlines',
            'message': (
                'Start working on a task due within the next '
                'three days.'
            ),
            'action': 'tasks',
        })

    if overdue_goal_count:
        recommendations.append({
            'type': 'goal',
            'title': 'Review an overdue goal',
            'message': (
                'Update its target date or decide on a smaller '
                'next step.'
            ),
            'action': 'goals',
        })
    elif active_goal_count and average_goal_progress < 100:
        recommendations.append({
            'type': 'goal',
            'title': 'Make progress on a goal',
            'message': (
                'Choose one active goal and complete a small '
                'step towards it today.'
            ),
            'action': 'goals',
        })

    if current_week_minutes < 300:
        recommendations.append({
            'type': 'study',
            'title': 'Build your study routine',
            'message': (
                'Consider scheduling a focused 30-minute '
                'study session.'
            ),
            'action': 'study',
        })

    if overdue_reminder_count or reminders_today_count:
        recommendations.append({
            'type': 'reminder',
            'title': 'Review your reminders',
            'message': (
                'Check your pending reminders and complete '
                'the ones that need attention.'
            ),
            'action': 'reminders',
        })

    if not recommendations:
        recommendations.append({
            'type': 'general',
            'title': 'Keep your momentum',
            'message': (
                'Review your goals and plan one useful '
                'activity for today.'
            ),
            'action': 'dashboard',
        })

    # 11. DAILY BRIEFING
    briefing_parts = []

    if overdue_count:
        briefing_parts.append(
            f'{overdue_count} overdue task(s) need attention'
        )

    if due_soon_count:
        briefing_parts.append(
            f'{due_soon_count} upcoming task deadline(s)'
        )

    if current_week_minutes:
        briefing_parts.append(
            f'{round(current_week_minutes / 60, 1)} study hours '
            'recorded in the last seven days'
        )

    if upcoming_event_count:
        briefing_parts.append(
            f'{upcoming_event_count} upcoming event(s)'
        )

    if overdue_reminder_count:
        briefing_parts.append(
            f'{overdue_reminder_count} overdue reminder(s)'
        )

    if briefing_parts:
        daily_briefing = (
            'Here is your current overview: '
            + '; '.join(briefing_parts)
            + '.'
        )
    else:
        daily_briefing = (
            'Your dashboard is ready. Add a task, set a goal '
            'or plan a study session to begin building your '
            'personal activity insights.'
        )

    # 12. RETURN REPORT
    return {
        'generated_at': timezone.now().isoformat(),
        'daily_briefing': daily_briefing,

        'summary': {
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'pending_tasks': pending_count,
            'overdue_tasks': overdue_count,
            'tasks_due_soon': due_soon_count,
            'task_completion_rate': completion_rate,

            'active_goals': active_goal_count,
            'completed_goals': completed_goal_count,
            'average_goal_progress': average_goal_progress,
            'overdue_goals': overdue_goal_count,

            'current_month_expenses': money(current_month_total),
            'current_month_income': money(current_month_income),
            'monthly_balance': money(monthly_balance),
            'previous_month_expenses': money(previous_month_total),
            'expense_change_percent': expense_change_percent,

            'current_week_study_minutes': current_week_minutes,
            'weekly_study_minutes': current_week_minutes,
            'previous_week_study_minutes': previous_week_minutes,
            'study_days_last_7_days': study_days,
            'study_sessions_last_7_days': study_session_count,
            'average_study_session_minutes': average_session_minutes,
            'study_change_percent': study_change_percent,

            'upcoming_events': upcoming_event_count,
            'overdue_reminders': overdue_reminder_count,
            'reminders_today': reminders_today_count,
        },

        'alerts': alerts,
        'insights': insights,
        'recommendations': recommendations,

        'expense_categories': [
            {
                'category': item['category'],
                'amount': money(item['total']),
            }
            for item in category_breakdown
        ],

        'study_subjects': [
            {
                'subject': item['subject'],
                'minutes': item['total_minutes'],
                'sessions': item['sessions'],
            }
            for item in subject_breakdown
        ],

        'priority_tasks': [
            {
                'id': task.id,
                'title': task.title,
                'priority': task.priority,
                'due_date': (
                    task.due_date.isoformat()
                    if task.due_date else None
                ),
            }
            for task in recommended_tasks[:5]
        ],
    }
