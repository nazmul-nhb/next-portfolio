'use client';

import {
    type Column,
    type ColumnDef,
    createSortedRowModel,
    type RowData,
    rowSortingFeature,
    type SortingState,
    sortFn_alphanumeric,
    sortFn_datetime,
    sortFn_text,
    tableFeatures,
    useTable,
} from '@tanstack/react-table';
import { ArrowUpDown, TableIcon } from 'lucide-react';
import { useState } from 'react';
import EmptyData from '@/components/misc/empty-data';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

const dataTableFeatures = tableFeatures({
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    sortFns: {
        alphanumeric: sortFn_alphanumeric,
        text: sortFn_text,
        datetime: sortFn_datetime,
    },
});

export type DataTableFeatures = typeof dataTableFeatures;

export type DataTableColumnDef<Data extends RowData, Value = unknown> = ColumnDef<
    DataTableFeatures,
    Data,
    Value
>;

interface DataTableProps<Data extends RowData> {
    columns: DataTableColumnDef<Data>[];
    data: Data[];
}

export function DataTable<Data extends RowData>({ columns, data }: DataTableProps<Data>) {
    const [sorting, setSorting] = useState<SortingState>([]);

    const table = useTable({
        data,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        features: dataTableFeatures,
    });

    return (
        <div className="overflow-hidden rounded-md border">
            <Table className="border-collapse">
                <TableHeader className="select-none">
                    {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                            {headerGroup.headers.map((header) => (
                                <TableHead key={header.id}>
                                    {header.isPlaceholder ? null : (
                                        <table.FlexRender header={header} />
                                    )}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows?.length ? (
                        table.getRowModel().rows.map((row) => (
                            <TableRow key={row.id}>
                                {row.getAllCells().map((cell) => (
                                    <TableCell key={cell.id}>
                                        <table.FlexRender cell={cell} />
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell className="h-24 text-center" colSpan={columns.length}>
                                <EmptyData
                                    description="No data to display."
                                    Icon={TableIcon}
                                    title="No data"
                                />
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}

export type SortableProps<Data extends RowData, Value = unknown> = {
    header: string;
    column: Column<DataTableFeatures, Data, Value>;
    className?: string;
};

export function SortableColumn<Data extends RowData, Value = unknown>({
    column,
    header,
    className,
}: SortableProps<Data, Value>) {
    return (
        <div
            className={cn('flex items-center cursor-pointer gap-2', className)}
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
            {header}
            <ArrowUpDown className="size-4" />
        </div>
    );
}
