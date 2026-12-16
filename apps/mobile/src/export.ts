import { Platform, Share } from 'react-native';

/** Hands the exported JSON to the user: a file download on web, the system share sheet (Drive, mail, …) on the phone. */
export async function shareExport(data: unknown): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  const name = `ilac-su-verilerim-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  // shortcut: shared as text (no file); add expo-file-system + expo-sharing if a .json attachment is needed.
  await Share.share({ title: name, message: json });
}
