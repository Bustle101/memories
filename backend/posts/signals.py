from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver
from .models import MediaFile


@receiver(post_delete, sender=MediaFile)
def delete_media_file(sender, instance, using, **kwargs):
    path = instance.file_path
    if path:
        transaction.on_commit(lambda: default_storage.delete(path), using=using, robust=True)
