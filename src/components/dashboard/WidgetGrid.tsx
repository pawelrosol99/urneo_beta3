'use client';

import { Responsive, WidthProvider } from 'react-grid-layout/legacy';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { 
  ClockWidget, 
  OrdersWidget, 
  NotepadWidget, 
  ScheduleWidget, 
  FuneralsWidget, 
  TimelineWidget, 
  ApplicationsWidget, 
  AdvancesWidget 
} from './widgets/index';
import { X, GripVertical } from 'lucide-react';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface Props {
  widgets: any[];
  isEditing: boolean;
  onLayoutChange: (layout: any) => void;
  onRemove: (id: string) => void;
  branchId?: string;
  shopId?: string;
}

export function WidgetGrid({ widgets, isEditing, onLayoutChange, onRemove, branchId, shopId }: Props) {
  const layouts = {
    lg: widgets.map(w => ({
      i: w.id,
      x: w.x,
      y: w.y,
      w: w.w,
      h: w.h,
      minW: 2,
      minH: 2
    }))
  };

  const renderWidget = (w: any) => {
    const key = w.widget?.key;
    switch (key) {
      case 'clock': return <ClockWidget branchId={branchId} shopId={shopId} />;
      case 'orders': return <OrdersWidget branchId={branchId} shopId={shopId} />;
      case 'notatnik': return <NotepadWidget branchId={branchId!} />;
      case 'schedule': return <ScheduleWidget branchId={branchId} shopId={shopId} />;
      case 'funerals': return <FuneralsWidget branchId={branchId!} />;
      case 'timeline': return <TimelineWidget branchId={branchId!} />;
      case 'applications': return <ApplicationsWidget branchId={branchId!} />;
      case 'advances': return <AdvancesWidget branchId={branchId} shopId={shopId} />;
      default: return <div className="p-4 bg-muted rounded-xl h-full flex items-center justify-center italic text-muted-foreground">Nieznany widget: {key}</div>;
    }
  };

  return (
    <ResponsiveGridLayout
      className="layout"
      layouts={layouts}
      breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
      cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
      rowHeight={100}
      isDraggable={isEditing}
      isResizable={isEditing}
      onLayoutChange={(currentLayout: any) => onLayoutChange(currentLayout)}
      draggableHandle=".drag-handle"
      margin={[20, 20]}
    >
      {widgets.map((w) => (
        <div key={w.id} className="relative group">
          <div className="h-full">
            {renderWidget(w)}
          </div>
          
          {isEditing && (
            <>
              {/* Drag Handle */}
              <div className="drag-handle absolute top-2 left-2 p-1.5 bg-background/80 backdrop-blur-sm border border-border rounded-lg cursor-move shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-50">
                <GripVertical className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              
              {/* Remove Button */}
              <button
                onClick={() => onRemove(w.id)}
                className="absolute top-2 right-2 p-1.5 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg hover:bg-destructive hover:text-white shadow-sm opacity-0 group-hover:opacity-100 transition-all z-50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      ))}
    </ResponsiveGridLayout>
  );
}
