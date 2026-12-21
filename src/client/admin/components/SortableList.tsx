import type { CSSProperties, ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export interface SortableItem {
  id: number;
  title?: string;
  name?: string;
}

interface SortableRowProps<T extends SortableItem> {
  item: T;
  render: (item: T, handle: ReactNode) => ReactNode;
}

function SortableRow<T extends SortableItem>({ item, render }: SortableRowProps<T>) {
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: "relative",
    zIndex: isDragging ? 2 : undefined,
  };
  const label = item.title ?? item.name ?? "item";
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="admin-icon-btn admin-handle"
      aria-label={`Reorder ${label}. Press Space to pick up, arrow keys to move, Space to drop.`}
      {...attributes}
      {...listeners}
    >
      <span aria-hidden="true">⠿</span>
    </button>
  );
  return (
    <div ref={setNodeRef} style={style} className={isDragging ? "admin-row-dragging" : undefined} role="listitem">
      {render(item, handle)}
    </div>
  );
}

/** Vertical sortable list with pointer and keyboard support (@dnd-kit). */
export default function SortableList<T extends SortableItem>({
  items,
  onReorder,
  label,
  render,
}: {
  items: T[];
  onReorder: (ids: number[]) => void;
  label: string;
  render: (item: T, handle: ReactNode) => ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(items, oldIndex, newIndex).map((item) => item.id));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div role="list" aria-label={label} className="admin-list">
          {items.map((item) => (
            <SortableRow key={item.id} item={item} render={render} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
