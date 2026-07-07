// Homework-related TypeScript types, modeled after the provided Java DTOs

import type { HomeworkSubmissionStatus } from "../enums/homeworkSubmissionStatus.enum.js";

// Use string union types for enums if not exported from models
export type Category = "welcome" | "listening" | string;
export type Grade = string;

export interface CreateHomeworkRequest {
    exerciseId: string;
    title: string;
    category: Category;
    grade?: Grade[];
    assignedTeacherId: string;
    assignedStudentId: string;
    startDate: Date;
    expiryDate: Date;
    username: string;
}

export interface UpdateHomeworkRequest {
    id: string;
    title?: string;
    category?: Category;
    grade?: Grade[];
    exerciseId?: string;
    assignedTeacherId?: string;
    assignedStudentId?: string;
    expiryDate?: Date;
    username?: string;
    score?: number;
    maxScore?: number;
    submittedJson?: any;
    submittedDate?: Date;
}

export interface HomeworkUserSummaryResponse {
    id: string;
    title: string;
    category: Category;
    grade?: Grade[];
    expiryDate: Date;
    score: number;
    maxScore: number;
    submissionStatus: HomeworkSubmissionStatus;
}

export interface SubmitHomeworkRequest {
    homeworkId: string;
    submittedJson: any;
    markingJson: any;
    score: number;
    maxScore: number;
}
export interface HomeworkSummaryFilter {
    classGroupIds?: string[];
    keyword?: string;
    schoolIds?: string[];
    grades?: string[];
    categories?: string[];
    submissionStatus?: string;
    markingStatus?: string;
    startDate?: Date;
    expiryDate?: Date;
    userId?: string;
    excludeFutureHomework?: boolean;
}

export interface UserHomeworkDtoList {
    id: string;
    title: string;
    submissionStatus: HomeworkSubmissionStatus;
    thumbnailSrc: string;
}

export interface HomeworkDetailResponse {
    id: string;
    title: string;
    category: Category;
    grade?: Grade[];
    startDate: Date;
    expiryDate: Date;
    username: string;
    score: number;
    maxScore: number;
    audioSrc?: string;
    contentJson?: string; // Always a JSON string: pending homework reads Exercise.content, submitted homework reads submittedJson/markingJson, and all traced write paths store strings.
    submittedDate?: Date;
    submissionStatus: HomeworkSubmissionStatus;
    markingStatus?: string;
    markedAt?: Date;
}

export interface MarkingDetailResponse {
    id: string;
    title: string;
    grade?: Grade[];
    username: string;
    score: number;
    maxScore: number;
    markingJson?: string; // Always a JSON string across admin save, legacy submit, and React Router auto-review flows.
    submittedDate?: Date;
    markedAt?: Date;
    school?: any; // Replace with SchoolDto.SchoolResponseDto if available
    classGroups?: any[]; // Replace with ClassGroupDto.ClassGroupResponseDto[] if available
}

export interface MarkingRequest {
    markingJson: any;
    score: number;
    maxScore: number;
}

export interface HomeworkAllSummaryFilter {
    classGroupIds?: string[];
    keyword?: string;
    schoolIds?: string[];
    grades?: string[];
    categories?: string[];
    submissionStatus?: string;
    markingStatus?: string;
    startDate?: Date;
    expiryDate?: Date;
    userId?: string;
}

export interface HomeworkEmbeddedExerciseDto {
    title: string;
    grade?: Grade[];
    category: Category;
}
