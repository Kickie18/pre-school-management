export type ColumnType = 'text' | 'date' | 'badge' | 'actions';

export interface TableColumn<T = Record<string, unknown>> {
  key: keyof T & string;
  label: string;
  type?: ColumnType;
  sortable?: boolean;
}

export interface TableAction<T = Record<string, unknown>> {
  icon: string;
  label: string;
  handler: (row: T) => void;
  visible?: (row: T) => boolean;
  color?: 'primary' | 'accent' | 'warn';
}
