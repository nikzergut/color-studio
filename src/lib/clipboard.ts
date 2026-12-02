import { writeText as writeNativeText } from "@tauri-apps/plugin-clipboard-manager";

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    // Works in Tauri when the clipboard plugin is available.
    await writeNativeText(text);
    return true;
  } catch {
    // Fall through to browser APIs.
  }

  try {
    if (!navigator.clipboard?.writeText) throw new Error("no clipboard api");
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fall through to legacy fallback.
  }

  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    return copied;
  } catch {
    return false;
  }
}
