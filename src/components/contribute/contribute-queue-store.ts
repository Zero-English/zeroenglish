import { create } from "zustand";
import type { DraftQuestion, DraftWord } from "./types";
import type { DraftConversation } from "./conversation-contribute-flow";

export type QueueDraftItem =
  | {
      id: string;
      kind: "quiz";
      title: string;
      subtitle: string;
      data: DraftQuestion;
    }
  | {
      id: string;
      kind: "vocabulary";
      title: string;
      subtitle: string;
      data: DraftWord;
    }
  | {
      id: string;
      kind: "conversation";
      title: string;
      subtitle: string;
      data: DraftConversation;
    };

interface ContributeQueueState {
  items: QueueDraftItem[];
  editingItem: QueueDraftItem | null;
  addItem: (item: QueueDraftItem) => void;
  updateItem: (id: string, item: QueueDraftItem) => void;
  removeItem: (id: string) => void;
  clearKind: (kind: QueueDraftItem["kind"]) => void;
  clearAll: () => void;
  setEditingItem: (item: QueueDraftItem | null) => void;
}

export const useContributeQueueStore = create<ContributeQueueState>((set) => ({
  items: [],
  editingItem: null,
  addItem: (item) =>
    set((state) => ({ items: [...state.items, item] })),
  updateItem: (id, nextItem) =>
    set((state) => ({
      items: state.items.map((it) => (it.id === id ? nextItem : it)),
    })),
  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((it) => it.id !== id),
    })),
  clearKind: (kind) =>
    set((state) => ({
      items: state.items.filter((it) => it.kind !== kind),
    })),
  clearAll: () => set({ items: [] }),
  setEditingItem: (editingItem) => set({ editingItem }),
}));
