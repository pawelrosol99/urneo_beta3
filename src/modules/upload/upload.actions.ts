'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

/**
 * Uploads a file to a Supabase storage bucket
 */
async function uploadToStorage(
  bucketName: string,
  filePath: string,
  formData: FormData,
  upsert = false
): Promise<string> {
  const file = formData.get('file') as File | null;
  if (!file) throw new Error('No file provided');

  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage
    .from(bucketName)
    .upload(filePath, buffer, { contentType: file.type, upsert });

  if (error) throw new Error(error.message);

  const { data: urlData } = supabase.storage.from(bucketName).getPublicUrl(filePath);
  return urlData.publicUrl;
}

/**
 * Uploads a user avatar image
 */
export async function uploadAvatarAction(formData: FormData) {
  const authUser = await requireAuth();
  
  const file = formData.get('file') as File | null;
  if (!file) throw new Error('No file provided');

  const ext = file.name.split('.').pop();
  const path = `${authUser.id}/avatar.${ext}`;
  
  const url = await uploadToStorage('avatars', path, formData, true);

  await supabase
    .from('users')
    .update({ photo_url: url })
    .eq('id', authUser.id);

  return url;
}

/**
 * Uploads a product image
 */
export async function uploadProductImageAction(formData: FormData) {
  const authUser = await requireAuth();
  
  const file = formData.get('file') as File | null;
  if (!file) throw new Error('No file provided');

  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${authUser.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  
  return uploadToStorage('products', path, formData, false);
}

/**
 * Uploads a vehicle image
 */
export async function uploadVehicleImageAction(formData: FormData) {
  const authUser = await requireAuth();
  
  const file = formData.get('file') as File | null;
  if (!file) throw new Error('No file provided');

  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${authUser.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  
  return uploadToStorage('vehicles', path, formData, false);
}

/**
 * Uploads an image for a notice (tablica ogĹ‚oszeĹ„). Uses bucket "notices" or falls back to "avatars" with notices/ prefix.
 */
export async function uploadNoticeImageAction(formData: FormData): Promise<string> {
  const authUser = await requireAuth();
  const file = formData.get('file') as File | null;
  if (!file) throw new Error('No file provided');
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${authUser.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  try {
    return await uploadToStorage('notices', path, formData, false);
  } catch {
    return await uploadToStorage('avatars', `notices/${path}`, formData, false);
  }
}

/**
 * Uploads a document related to a funeral (IDs, certificates, etc.)
 */
export async function uploadFuneralDocumentAction(formData: FormData): Promise<string> {
  const authUser = await requireAuth();
  const file = formData.get('file') as File | null;
  if (!file) throw new Error('No file provided');

  const ext = file.name.split('.').pop() ?? 'pdf';
  const path = `${authUser.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  
  // Use 'documents' bucket, fallback to 'avatars' with 'funerals/' prefix if 'documents' doesn't exist
  try {
    return await uploadToStorage('documents', `funerals/${path}`, formData, false);
  } catch {
    try {
      return await uploadToStorage('funerals', path, formData, false);
    } catch {
      return await uploadToStorage('avatars', `funerals/${path}`, formData, false);
    }
  }
}
