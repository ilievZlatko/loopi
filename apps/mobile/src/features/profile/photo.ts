import type { User } from '@loopi/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { api, session } from '@/core/api/api';
import { ApiException, guardApi } from '@/core/api/errors';

/** The photo's side in pixels: sharp on any avatar, small to send. */
export const PHOTO_SIZE = 512;

const photoKey = (user: Pick<User, 'id' | 'photo_updated_at'>) =>
  ['me', 'photo', user.id, user.photo_updated_at] as const;

/** A data URI for an image's base64. */
export const dataUri = (base64: string, type = 'image/jpeg') => `data:${type};base64,${base64}`;

/**
 * The rider's photo as a data URI, or undefined without one. Read through
 * the signed-in API, since only its owner may see it.
 */
export function useMyPhoto(user: User | undefined) {
  return useQuery({
    queryKey: user ? photoKey(user) : ['me', 'photo', 'none'],
    enabled: !!user?.photo_updated_at,
    staleTime: Infinity,
    queryFn: async () => {
      const blob = await guardApi(() => api.GET('/v1/me/photo', { parseAs: 'blob' }));
      return blobToDataUri(blob as Blob);
    },
  });
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ApiException('unknown'));
    reader.readAsDataURL(blob);
  });
}

export type PhotoSource = 'camera' | 'library';

/**
 * Lets the rider take or pick a square photo, then shrinks it to a small
 * JPEG. Undefined when they cancel; throws `permission` when refused.
 */
export async function choosePhoto(source: PhotoSource): Promise<string | undefined> {
  // The library picker runs outside the app and needs no access to the
  // rider's photos; only the camera asks.
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new ApiException('permission');
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  };
  const picked =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = picked.canceled ? undefined : picked.assets[0];
  if (!asset) return undefined;

  const image = await ImageManipulator.manipulate(asset.uri)
    .resize({ width: PHOTO_SIZE, height: null })
    .renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!saved.base64) throw new ApiException('unknown');
  return saved.base64;
}

/** Sends a new photo; the avatar shows it at once. */
export function useSetPhoto() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: async (base64: string): Promise<User> => {
      const user = await guardApi(() =>
        api.PUT('/v1/me/photo', { body: { image: base64, content_type: 'image/jpeg' } }),
      );
      queries.setQueryData(photoKey(user), dataUri(base64));
      await session.setUser(user);
      return user;
    },
  });
}

/** Removes the photo; the avatar shows initials again. */
export function useRemovePhoto() {
  return useMutation({
    mutationFn: async (): Promise<User> => {
      const user = await guardApi(() => api.DELETE('/v1/me/photo'));
      await session.setUser(user);
      return user;
    },
  });
}
