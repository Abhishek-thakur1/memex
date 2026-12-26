import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { IMAGE_MAX_PX } from '@memex/shared';

export type Picked = { kind: 'picked'; uri: string } | { kind: 'cancelled' } | { kind: 'denied' };

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 1,
};

/** Opens the gallery or camera, then the phone's own square crop. */
export async function pickImage(from: 'gallery' | 'camera'): Promise<Picked> {
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return { kind: 'denied' };
  }
  // The gallery needs no permission: Android's photo picker hands over just the chosen picture.
  const result =
    from === 'camera'
      ? await ImagePicker.launchCameraAsync(OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { kind: 'cancelled' };
  return { kind: 'picked', uri: await prepare(asset) };
}

/**
 * Square, at most 1080 px and compressed. Saving a new JPEG also drops the photo's hidden data,
 * such as where it was taken.
 */
async function prepare({ uri, width, height }: ImagePicker.ImagePickerAsset): Promise<string> {
  const side = Math.min(width, height);
  const edit = ImageManipulator.manipulate(uri);
  // Some phones let you leave the crop uneven, so the middle square is taken either way.
  if (width !== height) {
    edit.crop({
      originX: Math.floor((width - side) / 2),
      originY: Math.floor((height - side) / 2),
      width: side,
      height: side,
    });
  }
  if (side > IMAGE_MAX_PX) edit.resize({ width: IMAGE_MAX_PX, height: IMAGE_MAX_PX });
  const image = await edit.renderAsync();
  const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  return saved.uri;
}
