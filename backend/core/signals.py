from django.db.models.signals import pre_save
from django.dispatch import receiver
from .models import User, Notification


@receiver(pre_save, sender=User)
def notify_on_approval_status_change(sender, instance, **kwargs):
    """
    Create a notification when a user's approval status changes.
    Triggers when approval_status changes to approved or rejected.
    """
    if instance.pk:  
        try:
            old_user = User.objects.get(pk=instance.pk)
            
            if old_user.approval_status != instance.approval_status:
                
                if instance.approval_status == User.ApprovalStatus.APPROVED:
                    Notification.objects.create(
                        user=instance,
                        message=f"🎉 Your account has been approved! You now have full access as {instance.get_role_display()}."
                    )
                
                elif instance.approval_status == User.ApprovalStatus.REJECTED:
                    Notification.objects.create(
                        user=instance,
                        message=(
                            f"❌ Your request for {instance.get_role_display()} role has been rejected. "
                            f"You will continue with Viewer access. "
                            f"If you have questions, please contact support at bohdan.panasenko@aspira.hr"
                        )
                    )
                    
        except User.DoesNotExist:
            pass
