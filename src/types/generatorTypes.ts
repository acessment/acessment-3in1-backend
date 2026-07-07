// Types for generator service requests
export interface DiyRequest {
    prompt: string;
    internet: boolean;
}

export interface ReadingArticleRequest {
    prompt: string;
    model: string;
    word_count: number;
    level: string;
}

export interface ReadingExerciseRequest {
    article: any;
    title: string;
    level: string;
    totalNumOfQ: number;
    hasFitB: boolean;
    hasSQ: boolean;
    hasTFNG: boolean;
}

export interface ReadingExerciseDtoRequest {
    prompt: string;
    model: string;
    word_count: number;
    level: string;
    gender: string[];
    speed: number;
    hasFitB: boolean;
    hasSQ: boolean;
    hasTFNG: boolean;
    totalNumOfQ: number;
}

export interface ListeningScriptRequest {
    prompt: string;
    model: string;
    word_count: number;
    level: string;
}

export interface ListeningExerciseRequest {
    script: string;
    level: string;
}

export interface ListeningAudioRequest {
    script: string;
    gender: string[];
    speed: number;
    intro: boolean;
    autogender: boolean;
}

export interface ListeningExerciseDtoRequest {
    prompt: string;
    model: string;
    word_count: number;
    gender: string[];
    speed: number;
    level: string;
    intro: boolean;
    script: string;

    toListeningScriptRequest(): ListeningScriptRequest;
    toListeningExerciseRequest(scriptData: any): ListeningExerciseRequest;
    toListeningAudioRequest(scriptData: any): ListeningAudioRequest;
}

export interface GrammarExerciseRequest {
    selected_exercise_id: string;
    prompt: string;
    remarks: string;
    tenses: string[];
    totalNumOfQ: number;
    hasExample: boolean;
}

export interface GeneratePdfRequest {
    exercise_json: String;
    is_solution: boolean;
    show_index: boolean;
    watermark_text: string;
}

// Response interfaces
export interface ReadingExerciseRes {
    article: any;
    exercise: any;
}

export interface ListeningExerciseRes {
    script: any;
    exercise: any;
    audio: any;
}

export interface CloneExerciseRequest {
    image_b64s: string[];
    prompt: string;
}

export interface MarkingRequest {
    image_b64s: string[];
    exercise_json: any;
}

export interface ExplanationRequest {
    question: string;
    context: string;
}
