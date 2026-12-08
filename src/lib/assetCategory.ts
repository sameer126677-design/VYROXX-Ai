import { AssetCategory } from '../types';

export function inferAssetCategoryFromFile(file: File): AssetCategory {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) return 'Images';
  if (['mp4', 'webm', 'mov'].includes(ext)) return 'Videos';
  if (['mp3', 'wav', 'ogg'].includes(ext)) return 'Audio';
  return 'Other Files';
}
