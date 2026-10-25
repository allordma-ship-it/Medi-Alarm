import { getAccessToken } from './auth';
import type { DriveBackupPayload } from '../types/medication';

const BACKUP_FILE_NAME = 'mediremind_backup.json';

export interface DriveFileInfo {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
}

/**
 * Searches for an existing MediRemind backup file in the user's Drive.
 */
export async function findBackupFile(): Promise<DriveFileInfo | null> {
  const token = await getAccessToken();
  if (!token) throw new Error('يرجى تسجيل الدخول بحساب Google أولاً');

  const query = encodeURIComponent(`name = '${BACKUP_FILE_NAME}' and trashed = false`);
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'فشل البحث في Google Drive');
  }

  const data = await response.json();
  if (data.files && data.files.length > 0) {
    return data.files[0];
  }
  return null;
}

/**
 * Saves or updates medication data backup to Google Drive.
 */
export async function saveBackupToDrive(payload: DriveBackupPayload): Promise<DriveFileInfo> {
  const token = await getAccessToken();
  if (!token) throw new Error('يرجى تسجيل الدخول بحساب Google أولاً');

  const existingFile = await findBackupFile();
  const fileContent = JSON.stringify(payload, null, 2);

  if (existingFile) {
    // Update existing file content
    const updateResponse = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: fileContent,
      }
    );

    if (!updateResponse.ok) {
      throw new Error('فشل تحديث ملف النسخة الاحتياطية في Google Drive');
    }

    return {
      id: existingFile.id,
      name: BACKUP_FILE_NAME,
      modifiedTime: new Date().toISOString(),
    };
  } else {
    // 1. Create file metadata
    const createMetaResponse = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: BACKUP_FILE_NAME,
        mimeType: 'application/json',
        description: 'نسخة احتياطية لبيانات تذكير الأدوية والجرعات من تطبيق تذكير الدواء الذكي',
      }),
    });

    if (!createMetaResponse.ok) {
      const err = await createMetaResponse.json().catch(() => ({}));
      throw new Error(err.error?.message || 'فشل إنشاء ملف النسخة الاحتياطية');
    }

    const fileMeta = await createMetaResponse.json();

    // 2. Upload file content
    const uploadContentResponse = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileMeta.id}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: fileContent,
      }
    );

    if (!uploadContentResponse.ok) {
      throw new Error('فشل رفع محتوى النسخة الاحتياطية');
    }

    return {
      id: fileMeta.id,
      name: BACKUP_FILE_NAME,
      modifiedTime: new Date().toISOString(),
    };
  }
}

/**
 * Downloads and restores medication data from the Google Drive backup file.
 */
export async function downloadBackupFromDrive(fileId: string): Promise<DriveBackupPayload> {
  const token = await getAccessToken();
  if (!token) throw new Error('يرجى تسجيل الدخول بحساب Google أولاً');

  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('تعذر تحميل النسخة الاحتياطية من Google Drive');
  }

  const payload: DriveBackupPayload = await response.json();
  if (!payload || !Array.isArray(payload.medications)) {
    throw new Error('صيغة ملف النسخة الاحتياطية غير صالحة');
  }

  return payload;
}
