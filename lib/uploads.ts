/** Shown on the consent screen; change it when the terms change so people are asked again. */
export const TERMS_VERSION = '2026-12';
export const LICENCES = ['CC BY 4.0', 'CC BY-NC 4.0', 'CC0 1.0'] as const;
export const COMMUNITY_TYPES = ['3D model', 'Scan', 'Material', 'HDRI'] as const;
export const MODEL_ACCEPT = '.glb,.gltf,.fbx,.obj,.blend,.stl,.ply,.usdz,.hdr,.exr,.zip';
export const PREVIEW_ACCEPT = '.jpg,.jpeg,.png,.webp';

/** Trust the file's first bytes, not its name, before publishing an image. */
export function imageKind(b: Uint8Array) {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: 'png', mime: 'image/png' };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  const at = (i: number) => String.fromCharCode(...b.slice(i, i + 4));
  if (at(0) === 'RIFF' && at(8) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}
