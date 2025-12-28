
export interface Prompt {
  id: string;
  folderId: string;
  title: string;
  content: string;
  createdAt: number;
}

export interface Folder {
  id: string;
  name: string;
  order: number;
  createdAt: number;
}

export interface Template {
  id: string;
  title: string;
  content: string;
}

export interface AppState {
  folders: Folder[];
  prompts: Prompt[];
  templates: Template[];
  activeFolderId: string | null;
}
