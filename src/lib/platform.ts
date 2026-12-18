export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function openStageWindow(): Promise<void> {
  if (isTauri()) {
    try {
      const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
      const existing = await WebviewWindow.getByLabel('stage');
      if (existing) {
        await existing.unminimize();
        await existing.setFocus();
        return;
      }

      const stageWindow = new WebviewWindow('stage', {
        url: '/?view=stage',
        title: 'Stage — Anisong Jeopardy',
        width: 1280,
        height: 720,
        minWidth: 800,
        minHeight: 500,
        resizable: true,
      });

      stageWindow.once('tauri://error', (e) => {
        console.error('Failed to open Stage window:', e);
      });
      return;
    } catch (err) {
      console.error('Tauri WebviewWindow error, falling back to browser window.open:', err);
    }
  }

  window.open(
    `${window.location.origin}${window.location.pathname}?view=stage`,
    '_blank',
    'width=1280,height=720'
  );
}

export async function toggleStageFullscreen(): Promise<boolean> {
  if (isTauri()) {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    const isFull = await win.isFullscreen();
    await win.setFullscreen(!isFull);
    return !isFull;
  }

  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
    return true;
  } else {
    await document.exitFullscreen();
    return false;
  }
}
