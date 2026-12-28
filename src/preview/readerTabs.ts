/*
 * The open reader tabs. Each has a preview of its own, with its own notes
 * and translation, so any number of documents can be read side by side.
 */
import * as vscode from 'vscode';
import { READER_VIEW_TYPE } from './reader';
import type { PreviewManager } from './previewManager';

export type OpenInReader = (uri: vscode.Uri, line: number, column?: vscode.ViewColumn) => Promise<void>;

/** What belongs to one tab: its preview, and what is released with it. */
export interface ReaderTab {
  preview: PreviewManager;
  dispose(): void;
}

export class ReaderTabs implements vscode.Disposable {
  /** The open tabs, the one used last at the end. */
  private readonly tabs: ReaderTab[] = [];
  /** Lines to start at, for documents being opened from a link. */
  private readonly startLines = new Map<string, number>();

  constructor(private readonly create: (openInReader: OpenInReader) => ReaderTab) {}

  /** Fill the panel VS Code created for a document. */
  open(panel: vscode.WebviewPanel, uri: vscode.Uri): void {
    const tab = this.create((target, line, column) => this.show(target, line, column));
    this.tabs.push(tab);
    const viewState = panel.onDidChangeViewState(() => {
      if (panel.active) {
        this.tabs.push(...this.tabs.splice(this.tabs.indexOf(tab), 1));
      }
    });
    const line = this.startLines.get(uri.toString());
    this.startLines.delete(uri.toString());
    tab.preview.adopt(panel, uri, line);
    panel.onDidDispose(() => {
      viewState.dispose();
      const index = this.tabs.indexOf(tab);
      if (index !== -1) {
        this.tabs.splice(index, 1);
        tab.dispose();
      }
    });
  }

  /** The reader tab with the focus, else the one used last. */
  get active(): PreviewManager | undefined {
    return (this.tabs.find((tab) => tab.preview.webviewPanel?.active) ?? this.tabs.at(-1))?.preview;
  }

  /** The previews of all open reader tabs. */
  get previews(): PreviewManager[] {
    return this.tabs.map((tab) => tab.preview);
  }

  dispose(): void {
    this.tabs.splice(0).forEach((tab) => tab.dispose());
  }

  /** Open a document in a reader tab, or go to its tab when it has one. */
  private async show(uri: vscode.Uri, line: number, column?: vscode.ViewColumn): Promise<void> {
    const open = this.previews.find((preview) => preview.activeSourceUri?.toString() === uri.toString());
    if (open) {
      open.webviewPanel?.reveal();
      open.goToLine(line);
      return;
    }
    // Taken by open(), which VS Code may call after the command is done.
    this.startLines.set(uri.toString(), line);
    await vscode.commands.executeCommand('vscode.openWith', uri, READER_VIEW_TYPE, { viewColumn: column, preview: false });
  }
}
