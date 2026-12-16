'use client';

import {
  DndContext,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

let draggedAt = 0;
/** Evita que soltar un arrastre cuente como clic sobre el enlace. */
export const wasJustDragged = () => Date.now() - draggedAt < 300;

export function SortableList({
  id,
  ids,
  onReorder,
  layout,
  children,
}: {
  id: string;
  ids: string[];
  onReorder: (ids: string[]) => void;
  layout: 'grid' | 'list';
  children: React.ReactNode;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    draggedAt = Date.now();
    if (!e.over || e.active.id === e.over.id) return;
    const from = ids.indexOf(String(e.active.id));
    const to = ids.indexOf(String(e.over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(ids, from, to));
  };
  return (
    <DndContext id={id} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function useSortableItem(id: string) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id });
  return {
    ref: setNodeRef,
    listeners,
    isDragging,
    style: {
      transform: CSS.Translate.toString(transform),
      transition,
      zIndex: isDragging ? 5 : undefined,
    } as React.CSSProperties,
  };
}
