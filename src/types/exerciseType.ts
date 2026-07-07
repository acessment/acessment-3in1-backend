// Type definitions
interface CreateExerciseRequest {
    title: string;
    grade: string[];
    category: string;
    content: string; // Traced exercise creators send JSON.stringify(...) and the controller stores it verbatim.
    welcomeExercise: boolean;
    audioSrc?: string;
    thumbnailSrc: string;
}

interface UpdateExerciseRequest {
    id: string;
    title: string;
    grade: string[];
    category: string;
    content: string; // Traced exercise update flows stringify content before save, and readers JSON.parse on read.
    welcomeExercise: boolean;
    audioSrc?: string;
    thumbnailSrc?: string;
}

interface ExerciseFilter {
    categories?: string[];
    grades?: string[];
    createdStartedAt?: Date;
    createdEndedAt?: Date;
    keyword?: string;
    welcomeExercise?: boolean;
}

interface ExerciseResponse {
    id: string;
    title: string;
    grade: string[];
    category: string;
    content: string; // Exercise readers JSON.parse this; the controller returns the stored string unchanged.
    audioSrc?: string | null;
    welcomeExercise: boolean;
    updatedAt: Date;
    assignDate?: Date;
    uploadPDFLibrary?: boolean;
}

export type { CreateExerciseRequest, UpdateExerciseRequest, ExerciseFilter, ExerciseResponse };
