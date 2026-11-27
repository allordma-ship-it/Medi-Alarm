import { getAccessToken, setCachedAccessToken } from './auth';

/** Thrown when Google rejects the access token (expired or revoked): sign in again. */
export const AUTH_EXPIRED = 'AUTH_EXPIRED';

function checkAuth(response: Response): void {
  if (response.status === 401 || response.status === 403) {
    setCachedAccessToken(null); // never keep using a rejected token
    throw new Error(AUTH_EXPIRED);
  }
}

/**
 * Password for encrypting Drive backups, kept in memory for this session only
 * (entered in the Drive window); automatic backups run only while it is set,
 * so nothing is ever uploaded unencrypted.
 */
let sessionBackupPassword = '';
export const setSessionBackupPassword = (pw: string) => {
  sessionBackupPassword = pw;
};
export const getSessionBackupPassword = () => sessionBackupPassword;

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

  checkAuth(response);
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
/** Uploads the backup file content (already encrypted by the caller). */
export async function saveBackupToDrive(fileContent: string): Promise<DriveFileInfo> {
  const token = await getAccessToken();
  if (!token) throw new Error('يرجى تسجيل الدخول بحساب Google أولاً');

  const existingFile = await findBackupFile();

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

    checkAuth(updateResponse);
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
        description: 'نسخة احتياطية لبيانات تطبيق منبه الأدوية',
      }),
    });

    checkAuth(createMetaResponse);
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

    checkAuth(uploadContentResponse);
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
/** Downloads the backup file content (encrypted or, for old backups, plain JSON). */
export async function downloadBackupFromDrive(fileId: string): Promise<string> {
  const token = await getAccessToken();
  if (!token) throw new Error('يرجى تسجيل الدخول بحساب Google أولاً');

  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  checkAuth(response);
  if (!response.ok) {
    throw new Error('تعذر تحميل النسخة الاحتياطية من Google Drive');
  }
  return response.text();
}
