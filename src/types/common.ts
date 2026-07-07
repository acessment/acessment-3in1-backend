// Define the pipeline stages type
type PipelineStage = Record<string, any>;

// IPagination interface for standardized pagination response
interface IPagination<T> {
    content: T[];
    pageable: {
        pageNumber: number;
        pageSize: number;
        sort: {
            unsorted: boolean;
            sorted: boolean;
            empty: boolean;
        };
        offset: number;
        unpaged: boolean;
        paged: boolean;
    };
    totalPages: number;
    totalElements: number;
    last: boolean;
    numberOfElements: number;
    first: boolean;
    size: number;
    number: number; // Typically 0-indexed current page number from backend
    sort: {
        unsorted: boolean;
        sorted: boolean;
        empty: boolean;
    };
    empty: boolean;
}

// Type for pagination options
interface PaginationOptions {
    page: number;
    limit: number;
}

export type { PipelineStage, IPagination, PaginationOptions };
