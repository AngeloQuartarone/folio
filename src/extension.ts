/*
 * Folio — entry point.
 * Copyright (c) 2026 Angelo Quartarone.
 * Based on Markdown Preview Enhanced by Yiyi Wang (University of
 * Illinois/NCSA License). See LICENSE.md and UPSTREAM.md.
 */
import * as vscode from 'vscode';
import { SnapshotStore } from './changes/snapshots';
import { FONT_SIZE, SECTION, clampFontSize } from './config';
import { exportDocument } from './export/exportCommands';
import { migrateLegacyModels, migrateLegacySettings } from './legacy';
import { NotesController } from './notes/notesController';
import { OutlineFit } from './preview/outlineFit';
import { READER_VIEW_TYPE, registerReader, syncEditorAssociations } from './preview/reader';
import { PreviewManager, isMarkdownDocument } from './preview/previewManager';
import { ReaderTabs } from './preview/readerTabs';
import { WebviewMessage } from './messages';
import { isKnownSetting, pathSetting, validSetting } from './settingsView';
import { CODE_BLOCK_THEMES, PREVIEW_THEMES, PREVIEW_THEME_LABELS } from './themes';
import { languageName } from './translation/languages';
import { SUPPORTED_LANGUAGES } from './translation/offline/registry';
import { TranslationController } from './translation/translationController';

export interface ExtensionApi {
  /** The preview that follows the active editor. */
  preview: PreviewManager;
  readers: ReaderTabs;
  translation: TranslationController;
  notes: NotesController;
}

export function activate(context: vscode.ExtensionContext): ExtensionApi {
  migrateLegacyModels(context);
  void migrateLegacySettings(context);
  const snapshots = new SnapshotStore(vscode.Uri.joinPath(context.globalStorageUri, 'snapshots').fsPath);
  const preview = new PreviewManager(context.extensionUri, context.workspaceState, snapshots);
  const translation = new TranslationController(context, preview);
  const notes = new NotesController(preview);
  new OutlineFit(preview);
  const readers = new ReaderTabs((openInReader) => {
    const reader = new PreviewManager(context.extensionUri, context.workspaceState, snapshots, openInReader);
    const parts = [reader, new TranslationController(context, reader), new NotesController(reader)];
    new OutlineFit(reader);
    reader.onDidReceiveMessage((message) => void onSettingsMessage(message, context.extension.id));
    return { preview: reader, dispose: () => parts.forEach((part) => part.dispose()) };
  });
  /** The preview a command is for: the one with the focus, else the one used last. */
  const current = (): PreviewManager =>
    preview.webviewPanel?.active ? preview : (readers.active ?? preview);
  context.subscriptions.push(registerReader(readers), readers);
  if (vscode.workspace.getConfiguration(SECTION).get<boolean>('openInReader', false)) {
    void syncEditorAssociations();
  }
  context.subscriptions.push(preview, translation, notes);

  // VS Code's built-in Markdown extension hides its own preview buttons
  // (editor title, explorer and tab context menus) when this is set.
  const updateBuiltInPreviewButtons = () =>
    vscode.commands.executeCommand(
      'setContext',
      'hasCustomMarkdownPreview',
      vscode.workspace.getConfiguration(SECTION).get<boolean>('hideBuiltInPreviewButton', true),
    );
  void updateBuiltInPreviewButtons();
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(`${SECTION}.hideBuiltInPreviewButton`)) {
        void updateBuiltInPreviewButtons();
      }
    }),
  );

  const command = (id: string, callback: (...args: any[]) => unknown) =>
    context.subscriptions.push(vscode.commands.registerCommand(`${SECTION}.${id}`, callback));

  command('openPreviewToTheSide', (uri?: vscode.Uri) => {
    const target = markdownUri(uri);
    if (target) {
      preview.show(target, vscode.ViewColumn.Beside, true);
    }
  });

  command('openPreview', (uri?: vscode.Uri) => {
    const target = markdownUri(uri);
    if (target) {
      preview.show(target, vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One, false);
    }
  });

  command('syncPreview', () => {
    preview.syncToEditor();
    readers.previews.forEach((reader) => reader.syncToEditor());
  });

  command('toggleFocusMode', () => {
    if (current().webviewPanel) {
      current().postMessage({ type: 'toggleFocusMode' });
    } else {
      void vscode.window.showInformationMessage('Open the Folio preview first.');
    }
  });

  command('addNote', () => {
    if (current().webviewPanel) {
      current().postMessage({ type: 'addNote' });
    } else {
      void vscode.window.showInformationMessage('Open the Folio preview first.');
    }
  });

  // One pixel at a time, within the setting's range; reset goes back to the default.
  const changeTextSize = async (change: 1 | -1 | 0) => {
    const config = vscode.workspace.getConfiguration(SECTION);
    const before = clampFontSize(config.get<number>('reading.fontSize', FONT_SIZE.default));
    const size = change === 0 ? undefined : clampFontSize(before + change);
    if (size === before) {
      void vscode.window.setStatusBarMessage(`Text size ${size} px — the ${change > 0 ? 'largest' : 'smallest'}`, 2000);
      return;
    }
    await config.update('reading.fontSize', size, vscode.ConfigurationTarget.Global);
    // The preview says it itself.
    if (!current().webviewPanel) {
      void vscode.window.setStatusBarMessage(`Text size ${size ?? FONT_SIZE.default} px`, 2000);
    }
  };
  command('increaseTextSize', () => changeTextSize(1));
  command('decreaseTextSize', () => changeTextSize(-1));
  command('resetTextSize', () => changeTextSize(0));

  // The reader tab and the text editor of the same file, one or the other.
  command('openInReader', (uri?: vscode.Uri) => {
    const target = markdownUri(uri);
    if (target) {
      void vscode.commands.executeCommand('vscode.openWith', target, READER_VIEW_TYPE);
    }
  });

  command('openSource', (uri?: vscode.Uri) => {
    const target = uri instanceof vscode.Uri ? uri : current().activeSourceUri;
    if (target) {
      void vscode.commands.executeCommand('vscode.openWith', target, 'default');
    }
  });

  command('toggleScrollSync', async () => {
    const config = vscode.workspace.getConfiguration(SECTION);
    const value = !config.get<boolean>('scrollSync', true);
    await config.update('scrollSync', value, vscode.ConfigurationTarget.Global);
    void vscode.window.setStatusBarMessage(`Scroll sync ${value ? 'on' : 'off'}`, 2000);
  });

  command('selectPreviewTheme', () =>
    pickSetting('previewTheme', PREVIEW_THEMES, 'Preview theme', PREVIEW_THEME_LABELS),
  );

  command('selectCodeBlockTheme', () =>
    pickSetting('codeBlockTheme', CODE_BLOCK_THEMES, 'Code block theme'),
  );

  command('exportPdf', (uri?: vscode.Uri) =>
    exportDocument(context, markdownUri(uri, current().activeSourceUri), 'pdf'),
  );

  command('exportHtml', (uri?: vscode.Uri) =>
    exportDocument(context, markdownUri(uri, current().activeSourceUri), 'html'),
  );

  command('manageOfflineLanguages', () => translation.manageLanguages());

  // Translate the whole document in the preview (again: show the original only).
  command('translateDocument', async (uri?: vscode.Uri) => {
    if (!current().webviewPanel) {
      const target = markdownUri(uri);
      if (!target) {
        return;
      }
      const ready = new Promise<void>((resolve) =>
        preview.onDidReceiveMessage((message) => message.type === 'ready' && resolve()),
      );
      preview.show(target, vscode.ViewColumn.Beside, true);
      await ready;
    }
    current().postMessage({ type: 'toggleDocumentTranslation' });
  });

  command('copyNotesForAI', (uri?: vscode.Uri) => notes.copyForAI(markdownUri(uri, current().activeSourceUri)));

  command('toggleTranslation', async () => {
    const config = vscode.workspace.getConfiguration(SECTION);
    const value = !config.get<boolean>('translation.enabled', true);
    await config.update('translation.enabled', value, vscode.ConfigurationTarget.Global);
    void vscode.window.setStatusBarMessage(`Translation tooltips ${value ? 'on' : 'off'}`, 2000);
  });

  command('setTargetLanguage', async () => {
    const config = vscode.workspace.getConfiguration(SECTION);
    const current = config.get<string>('translation.targetLanguage', 'it');
    const picked = await vscode.window.showQuickPick(
      SUPPORTED_LANGUAGES.map((code) => ({
        label: languageName(code),
        description: code === current ? `${code} (current)` : code,
        code,
      })),
      { title: 'Translate into' },
    );
    if (picked) {
      await config.update('translation.targetLanguage', picked.code, vscode.ConfigurationTarget.Global);
    }
  });

  preview.onDidReceiveMessage((message) => void onSettingsMessage(message, context.extension.id));

  return { preview, readers, translation, notes };
}

/**
 * Settings requests from the preview. Values are checked against the
 * settings description; paths are only chosen with VS Code's dialog.
 */
async function onSettingsMessage(message: WebviewMessage, extensionId: string): Promise<void> {
  const config = vscode.workspace.getConfiguration(SECTION);
  const target = vscode.ConfigurationTarget.Global;
  switch (message.type) {
    case 'setSetting': {
      const value = validSetting(message.key, message.value);
      if (value !== undefined) {
        await config.update(message.key, value, target);
      }
      break;
    }
    case 'resetSetting':
      if (isKnownSetting(message.key)) {
        await config.update(message.key, undefined, target);
      }
      break;
    case 'choosePath': {
      const path = pathSetting(message.key);
      if (!path) {
        break;
      }
      const picked = await vscode.window.showOpenDialog({
        canSelectFolders: path.folder,
        canSelectFiles: !path.folder,
        canSelectMany: false,
        openLabel: 'Select',
      });
      if (picked?.[0]) {
        await config.update(message.key, picked[0].fsPath, target);
      }
      break;
    }
    case 'command':
      switch (message.command) {
        case 'exportPdf':
        case 'exportHtml':
        case 'manageOfflineLanguages':
          await vscode.commands.executeCommand(`${SECTION}.${message.command}`);
          break;
        case 'openSettings':
          await vscode.commands.executeCommand('workbench.action.openSettings', `@ext:${extensionId}`);
          break;
      }
      break;
  }
}

export function deactivate(): void {
  // Disposables are released through context.subscriptions.
}

/**
 * The Markdown file a command applies to: the explicit argument (explorer
 * or editor title menus), else the active editor, else `fallback`.
 */
function markdownUri(uri?: vscode.Uri, fallback?: vscode.Uri): vscode.Uri | undefined {
  if (uri instanceof vscode.Uri) {
    return uri;
  }
  const editor = vscode.window.activeTextEditor;
  if (editor && isMarkdownDocument(editor.document)) {
    return editor.document.uri;
  }
  if (fallback) {
    return fallback;
  }
  void vscode.window.showInformationMessage('Open a Markdown file first.');
  return undefined;
}

async function pickSetting(
  key: string,
  values: readonly string[],
  title: string,
  labels: Record<string, string> = {},
): Promise<void> {
  const config = vscode.workspace.getConfiguration(SECTION);
  const current = config.get<string>(key);
  const label = (value: string) => labels[value] ?? value.replace(/\.css$/, '');
  const items = values.map((value) => ({
    label: label(value),
    description: value === current ? 'current' : undefined,
    value,
  }));
  const picked = await vscode.window.showQuickPick(items, {
    title,
    placeHolder: current && label(current),
  });
  if (picked) {
    await config.update(key, picked.value, vscode.ConfigurationTarget.Global);
  }
}
