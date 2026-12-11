export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function saveTextFile(
  fileName: string,
  content: string,
  mimeType: string,
  filters?: Array<{ name: string; extensions: string[] }>
): Promise<{ canceled: boolean }> {
  if (isTauriRuntime()) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const { writeTextFile } = await import('@tauri-apps/plugin-fs');
      const targetPath = await save({
        defaultPath: fileName,
        filters,
      });
      if (!targetPath) return { canceled: true };
      await writeTextFile(targetPath, content);
      return { canceled: false };
    } catch (err) {
      console.warn('Tauri file save fallback to browser download:', err);
    }
  }

  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { canceled: false };
}

export async function pickJsonFile(): Promise<{ canceled: boolean; content?: string }> {
  if (isTauriRuntime()) {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const { readTextFile } = await import('@tauri-apps/plugin-fs');
      const selected = await open({
        multiple: false,
        filters: [{ name: 'JSON Backup', extensions: ['json'] }],
      });
      if (!selected || Array.isArray(selected)) return { canceled: true };
      const content = await readTextFile(selected);
      return { canceled: false, content };
    } catch (err) {
      console.warn('Tauri file open fallback to browser input:', err);
    }
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve({ canceled: true });
        return;
      }
      const text = await file.text();
      resolve({ canceled: false, content: text });
    };
    input.oncancel = () => resolve({ canceled: true });
    input.click();
  });
}

export function printHtmlDocument(htmlContent: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = htmlContent;
  document.body.appendChild(iframe);

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.warn('Gagal mencetak melalui iframe, membuka tab baru:', err);
      const win = window.open('', '_blank', 'width=820,height=900');
      if (win) {
        win.document.write(htmlContent);
        win.document.close();
        win.focus();
        win.print();
      }
    }
    setTimeout(() => {
      iframe.remove();
    }, 2500);
  };
}
