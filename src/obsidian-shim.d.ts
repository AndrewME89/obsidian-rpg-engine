declare module 'obsidian' {
  export class Plugin { app: any; addCommand: any; addRibbonIcon: any; addSettingTab: any; registerEvent: any; registerView: any; registerInterval: any; loadData: any; saveData: any; }
  export class Notice { constructor(message: string, timeout?: number); }
  export class TFile { path: string; basename: string; extension: string; }
  export class WorkspaceLeaf { view: any; setViewState(state: any): Promise<void>; }
  export class ItemView { contentEl: HTMLElement; app: any; constructor(leaf: WorkspaceLeaf); getViewType(): string; getDisplayText(): string; getIcon(): string; onOpen(): Promise<void>; onClose(): Promise<void>; }
  export class Modal { contentEl: HTMLElement; modalEl: HTMLElement; app: any; constructor(app: any); open(): void; close(): void; onOpen(): void; onClose(): void; }
  export class App {}
  export class PluginSettingTab { containerEl: HTMLElement; app: any; constructor(app: App, plugin: any); display(): void; }
  export class Setting { constructor(containerEl: HTMLElement); setName(name: string): this; setDesc(desc: string): this; addText(cb: (c: any) => any): this; addTextArea(cb: (c: any) => any): this; addToggle(cb: (c: any) => any): this; addDropdown(cb: (c: any) => any): this; addButton(cb: (c: any) => any): this; addSlider(cb: (c: any) => any): this; }
  export function normalizePath(path: string): string;
  export interface CachedMetadata { headings?: Array<{ heading: string; level: number }>; links?: any[]; tags?: Array<{ tag: string }>; }
}
